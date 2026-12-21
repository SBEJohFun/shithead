const sharp = require('sharp');
const lines = require('node:readline').createInterface({input:process.stdin});
(async()=>{for await(const line of lines){
 const [size,svg]=JSON.parse(line);
 const png=await sharp(Buffer.from(svg)).resize(size,size).png().toBuffer();
 console.log(png.toString('base64'));
}})();
