// Envía un aviso "Horario actualizado" (sin datos) a cada suscripción.
// Uso: VAPID_PUB=... VAPID_D=... node tools/push.mjs subs.json
import {readFileSync} from "fs";import {createPrivateKey,sign} from "crypto";import {execFileSync} from "child_process";
const pub=process.env.VAPID_PUB,d=process.env.VAPID_D;if(!pub||!d){console.error("Faltan VAPID_PUB/VAPID_D");process.exit(1)}
const P=Buffer.from(pub,"base64url"),key=createPrivateKey({key:{kty:"EC",crv:"P-256",d,x:P.subarray(1,33).toString("base64url"),y:P.subarray(33,65).toString("base64url")},format:"jwk"});
const b64=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
let subs=JSON.parse(readFileSync(process.argv[2],"utf8"));if(!Array.isArray(subs))subs=Object.values(subs).flat();
const gone=[];let ok=0;
for(const s of subs){const ep=typeof s==="string"?s:s.endpoint;if(!ep)continue;try{
 const aud=new URL(ep).origin,h=b64({typ:"JWT",alg:"ES256"})+"."+b64({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:"mailto:comunionesya@cateringya.com"});
 const jwt=h+"."+sign("sha256",Buffer.from(h),{key,dsaEncoding:"ieee-p1363"}).toString("base64url");
 const code=execFileSync("curl",["-s","-o","/dev/null","-w","%{http_code}","-m","20","-X","POST",ep,"-H","TTL: 86400","-H","Urgency: high","-H","Content-Length: 0","-H",`Authorization: vapid t=${jwt}, k=${pub}`]).toString().trim();
 if(code==="404"||code==="410")gone.push(ep);else if(+code>=200&&+code<300)ok++;console.log(code,ep.slice(0,60))}catch(e){console.log("ERR",ep.slice(0,60))}}
console.log(JSON.stringify({ok,gone}));
