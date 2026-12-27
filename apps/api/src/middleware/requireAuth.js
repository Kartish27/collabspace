import jwt from "jsonwebtoken";

export function requireAuth(req, res, next){
    const header = req.headers.authorization;

    if( !header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing or malformed Authorization header" });
    }
    const token = header.slice("Bearer ".length);

    let payload;
    try{
        payload=jwt.verify(token, process.env.JWT_SECRET, {algorithms: ["HS256"]});
    }catch(err){
        if(err.name === "TokenExpiredError"){
            return res.status(401).json({ error: "Token expired" });
        }
        return res.status(401).json({ error: "Invalid token"});
    }
    req.user = { id: payload.userId };
    next();
}