const { ImageKit } = require("@imagekit/nodejs");
const ImageKitClient = new ImageKit({
    privateKey:process.env.IMAGEKIT_PRIVATE_KEY,
    timeout: 45000,
    maxRetries: 0,
})
async function uploadFile(file){
    const result = await ImageKitClient.files.upload({
        file,
        fileName:"music_" + Date.now(),
        folder:"Shopify-backend/music"
    })
    return result
}
module.exports = uploadFile