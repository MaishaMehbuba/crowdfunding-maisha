export const verifyRole = (...roles) => (req, res, next) => {
  if (!req.decoded || !roles.includes(req.decoded.role)) {
    return res.status(403).json({ message: "Forbidden access" });
  }
  next();
};
