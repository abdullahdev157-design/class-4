const express = require("express")
const authConroller = require("../controller/auth.controller")

const router = express.Router()

router.post("/register", authConroller.registerUser)
router.post("/login", authConroller.loginUser)
router.post("/logOut", authConroller.logOutUser)


module.exports = router