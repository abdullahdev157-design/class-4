const mongoose = require("mongoose");
const uploadFile = require("../services/storage.service");
const musicModel = require("../models/music.model.js");
const albumModel = require("../models/album.model.js");

async function createMusic(req, res) {
  const { title } = req.body;
  const file = req.file;
  if (!title) {
    return res.status(400).send("Music title required ha");
  }
  if (!file) {
    return res.status(400).send("Music file required ha");
  }

  try {
    const result = await uploadFile(file.buffer.toString("base64"));
    const resultMusic = await musicModel.create({
      uri: result.url,
      title,
      artist: new mongoose.Types.ObjectId(req.user.id),
    });
    return res.status(201).json({
      message: "music created successfully",
      music: {
        id: resultMusic._id,
        url: result.url,
        title,
        artist: req.user.id,
      },
    });
  } catch (err) {
    console.error("Create music error:", err);
    return res.status(502).json({
      message: "Music upload service failed. Please try again.",
    });
  }
}
async function createAlbum(req, res) {
  const { title, musics } = req.body;
  const album = await albumModel.create({
    title,
    artist: req.user.id,
    musics: musics,
  });
  res.status(201).json({
    message: "Album create ho gia",
    id: album._id,
    title: album.title,
    artist: album.artist,
    musics: album.musics,
  });
}
async function getAllMusics(req, res) {
  const musics = await musicModel.find().limit(1).skip(1);
  res.status(200).json({
    message: "Musics fetched successfully",
    musics,
  });
}
async function getAllAlbums(req, res) {
  const album = await albumModel
    .find()
    .select("title artist")
    .populate("artist");
  res.status(200).json({
    message: "Album fetch successfully",
    album,
  });
}
async function getAlbumById(req,res){
const albumId = req.params.albumId
const album = await albumModel.findById(albumId).populate("musics").populate("artist")
return res.status(200).json({
  message:"fetch album by id successfully",
  album

})
}

module.exports = { createMusic, createAlbum, getAllMusics, getAllAlbums,getAlbumById };
