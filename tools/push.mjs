// Avisos web push.
// Uso general:   VAPID_PUB=... VAPID_D=... node tools/push.mjs subs.json
//   subs.json = {nombre:[suscripción,...]} o [suscripción,...]  -> aviso «Horario actualizado» (sin datos)
// Uso personal:  VAPID_PUB=... VAPID_D=... node tools/push.mjs --msg avisos.json
//   avisos.json = [{"sub":<suscripción>,"title":"...","body":"..."}]  -> aviso con texto (cifrado)
import {readFileSync,writeFileSync,mkdtempSync} from "fs";import crypto from "crypto";import {execFileSync} from "child_process";import {tmpdir} from "os";import {join} from "path";
const SUBJ="https://comunionesya.github.io/horario-ya/";
const hk=(salt,ikm,info,len)=>Buffer.from(crypto.hkdfSync("sha256",ikm,salt,info,len));
export function encrypt(sub,text){const ua=Buffer.from(sub.keys.p256dh,"base64url"),auth=Buffer.from(sub.keys.auth,"base64url");
 const ec=crypto.createECDH("prime256v1");ec.generateKeys();const as=ec.getPublicKey(),sh=ec.computeSecret(ua),salt=crypto.randomBytes(16);
 const ikm=hk(auth,sh,Buffer.concat([Buffer.from("WebPush: info\0"),ua,as]),32),cek=hk(salt,ikm,Buffer.from("Content-Encoding: aes128gcm\0"),16),nonce=hk(salt,ikm,Buffer.from("Content-Encoding: nonce\0"),12);
 const c=crypto.createCipheriv("aes-128-gcm",cek,nonce),ct=Buffer.concat([c.update(Buffer.concat([Buffer.from(text),Buffer.from([2])])),c.final(),c.getAuthTag()]),rs=Buffer.alloc(4);rs.writeUInt32BE(4096);
 return Buffer.concat([salt,rs,Buffer.from([as.length]),as,ct])}
function main(){const pub=process.env.VAPID_PUB,d=process.env.VAPID_D;if(!pub||!d){console.error("Faltan VAPID_PUB/VAPID_D");process.exit(1)}
 const P=Buffer.from(pub,"base64url"),key=crypto.createPrivateKey({key:{kty:"EC",crv:"P-256",d,x:P.subarray(1,33).toString("base64url"),y:P.subarray(33,65).toString("base64url")},format:"jwk"});
 const b64=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
 const send=(sub,body)=>{const ep=sub.endpoint,aud=new URL(ep).origin,h=b64({typ:"JWT",alg:"ES256"})+"."+b64({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:SUBJ});
  const jwt=h+"."+crypto.sign("sha256",Buffer.from(h),{key,dsaEncoding:"ieee-p1363"}).toString("base64url");
  const a=["-s","-o","/dev/null","-w","%{http_code}","-m","20","-X","POST",ep,"-H","TTL: 86400","-H","Urgency: high","-H",`Authorization: vapid t=${jwt}, k=${pub}`];
  if(body){const f=join(mkdtempSync(join(tmpdir(),"wp")),"b");writeFileSync(f,body);a.push("-H","Content-Encoding: aes128gcm","-H","Content-Type: application/octet-stream","--data-binary","@"+f)}else a.push("-H","Content-Length: 0");
  return execFileSync("curl",a).toString().trim()};
 const msg=process.argv[2]==="--msg",file=process.argv[msg?3:2];let L=JSON.parse(readFileSync(file,"utf8"));
 if(!msg){if(!Array.isArray(L))L=Object.values(L).flat();L=L.map(s=>({sub:s}))}
 const gone=[];let ok=0;
 for(const it of L){const s=it.sub;if(!s||!s.endpoint)continue;try{const body=msg&&s.keys?encrypt(s,JSON.stringify({title:it.title||"Horario Ya",body:it.body||""})):null;
  const code=send(s,body);if(code==="404"||code==="410")gone.push(s.endpoint);else if(+code>=200&&+code<300)ok++;console.log(code,s.endpoint.slice(0,60))}catch(e){console.log("ERR",String(e.message).slice(0,80))}}
 console.log(JSON.stringify({ok,gone}))}
if(process.argv[1]&&process.argv[1].endsWith("push.mjs"))main();
