const jwt = require('jsonwebtoken');

async function optionalAuthToken(req, res, next) {
  try {
    const token = req.cookies?.token;

    if (!token) {
      req.userId = null;
      req.userEmail = null;
      return next();
    }

    jwt.verify(token, process.env.TOKEN_SECRET_KEY, (err, decoded) => {
      if (err) {
        req.userId = null;
        req.userEmail = null;
      } else {
        req.userId = decoded?._id || null;
        req.userEmail = decoded?.email || null;
      }
      next();
    });
  } catch (err) {
    res.status(400).json({
      message: err.message || err,
      data: [],
      error: true,
      success: false,
    });
  }
}

module.exports = optionalAuthToken;
