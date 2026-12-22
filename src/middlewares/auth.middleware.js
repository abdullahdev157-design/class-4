const jwt = require("jsonwebtoken");

async function authArtist(req, res, next) {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).send("token nahi milla album ma");
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "artist") {
      return res
        .status(403)
        .send("Ap Album nahi bana sakte ap artist nahi han");
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.log("auth artist middleware Error", err);
    res.status(401).send("auth artist middleware Error");
  }
}
async function authUser(req, res,next) {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).send("token nahi milla album ma");
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "user") {
      return res.status(403).send("Ap user nahi hain");
    }

    req.user = decoded;
    next();
  } catch (err) {
    console.log("auth User middleware Error", err);
    res.status(401).send("auth User middleware Error");
  }
}
module.exports = { authArtist,authUser};
