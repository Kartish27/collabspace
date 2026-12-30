import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js"
import { formatZodError } from "../lib/validation.js";
import { requireMembership } from "../middleware/requireMembership.js";

const router = Router();

const workspaceSchema = z.object({
    name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
});

router.post("/", async(req, res) => {
    const parsed = workspaceSchema.safeParse(req.body);
    if (!parsed.success){
        return res.status(400).json({
            error: "Validation failed!",
            details: formatZodError(parsed.error),
        });
    }
    const { name } = parsed.data;

    const workspace = await prisma.$transaction(async (tx) => {
        const ws = await tx.workspace.create({
            data: { name },
            select: { id: true, name: true, createdAt: true },
        });
        await tx.membership.create({
            data: { workspaceId: ws.id, userId: req.user.id,  role: "OWNER"},
        });
        return ws;
    });

    return res.status(201).json({ workspace: { ...workspace, role: "OWNER" } });
});

router.get("/", async (req,res) => {
    const memberships = await prisma.membership.findMany({
        where: { userId: req.user.id },
        select: {
            role: true,
            workspace: { select: { id: true, name: true, createdAt: true }},
        },
        orderBy: { createdAt: "desc" },
    });

    const workspaces = memberships.map((m) => ({ ...m.workspace, role: m.role }));
    return res.json({ workspaces });
});

router.get("/:id", requireMembership("VIEWER"), async (req,res) => {
    const workspace = await prisma.workspace.findUnique({
        where: {id: req.params.id},
        select: {
            id: true,
            name: true,
            createdAt: true,
            _count: { select: { memberships: true, documents: true } },
        },
    });

    return res.json({ workspace: { ...workspace, role: req.membership.role } });
});

router.patch("/:id", requireMembership("EDITOR"), async (req,res) =>{
 const parsed = workspaceSchema.safeParse(req.body);
 if(!parsed.success){
    return res.status(400).json({
        error: "Validation failed!",
        details: formatZodError(parsed.error),
    });
 }
 const workspace = await prisma.workspace.update({
    where: { id: req.params.id },
    data: { name: parsed.data.name },
    select: { id: true, name: true, createdAt: true, updatedAt: true},
 });

 return res.json({ workspace: { ...workspace, role: req.membership.role }});
});

router.delete("/:id", requireMembership("OWNER"), async (req,res) => {
    await prisma.workspace.delete({
        where: {id: req.params.id},
    });

    return res.status(204).end();
})

export default router;