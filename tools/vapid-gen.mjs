// Genera un par de claves VAPID. Guarda {pub,d} en el fichero indicado y muestra solo la pública.
import {generateKeyPairSync} from "crypto";import {writeFileSync} from "fs";
const {publicKey,privateKey}=generateKeyPairSync("ec",{namedCurve:"prime256v1"});const pj=publicKey.export({format:"jwk"}),sj=privateKey.export({format:"jwk"});
const pub=Buffer.concat([Buffer.from([4]),Buffer.from(pj.x,"base64url"),Buffer.from(pj.y,"base64url")]).toString("base64url");
writeFileSync(process.argv[2]||"/tmp/vapid.json",JSON.stringify({pub,d:sj.d}));console.log(pub);
