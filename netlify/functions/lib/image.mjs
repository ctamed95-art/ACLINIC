export async function sanitizeImage(b){
 if(!Buffer.isBuffer(b)||b.length>500000||b.length<12)throw Error('Invalid image size');
 const jpeg=b[0]===255&&b[1]===216&&b[2]===255,png=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),webp=b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
 if(!jpeg&&!png&&!webp)throw Error('Unsupported image format');
 const {default:sharp}=await import('sharp');
 return sharp(b,{limitInputPixels:12000000,failOn:'error'}).rotate().resize({width:1200,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer();
}
