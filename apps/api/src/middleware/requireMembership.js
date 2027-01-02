import prisma from "../lib/prisma.js";

const ROLE_RANK = { VIEWER: 1, EDITOR: 2, OWNER: 3 };

export function requireMembership(minRole = "VIEWER", paramName = "id") {
    return async (req, res, next) => {
        const membership = await prisma.membership.findUnique({
            where: {
                userId_workspaceId: { userId: req.user.id, workspaceId: req.params[paramName]}, 
            },
        });

        if(!membership) {
            return res.status(404).json({ error: "Workspace not found" });
        }
        if (ROLE_RANK[membership.role] < ROLE_RANK[minRole]){
            return res.status(403).json({ error: "Insufficient permissions" });
        }
        req.membership = membership;
        next();
    }
}