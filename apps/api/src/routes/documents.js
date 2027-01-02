import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { formatZodError } from "../lib/validation.js";
import { requireMembership } from "../middleware/requireMembership.js";

const router = Router({ mergeParams: true });

const createDocSchema = z.object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    content: z.string().max(100_000, "Content is too large").optional(),
});

const updateDocSchema = z
.object({
    title: z.string().trim().min(1, "Title cannot be empty").max(200).optional(),
    content: z.string().max(100_000, "Content is too large").optional(),
})
.refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "Provide at least title or content to update",
});

router.post("/", requireMembership("EDITOR", "workspaceId"), async (req, res) =>{
    const parsed = createDocSchema.safeParse(req.body ?? {});
    if(!parsed.success) {
        return res.status(400).json({
            error: "Validation failed!",
            details: formatZodError(parsed.error),
        });
    }

    const document = await prisma.document.create({
        data: {
            title: parsed.data.title,
            content: parsed.data.content,
            workspaceId: req.params.workspaceId,
            authorId: req.user.id,
        },
        select: {
            id: true,
            title: true,
            content: true,
            workspaceId: true,
            createdAt: true,
            updatedAt: true,
            author: { select: {id: true, name: true}},
        },
    });
    
    return res.status(201).json({ document });
});

router.get("/", requireMembership("VIEWER", "workspaceId"), async(req, res) =>{
    const documents = await prisma.document.findMany({
        where: { workspaceId: req.params.workspaceId },
        select: {
            id: true,
            title: true,
            createdAt: true,
            updatedAt: true,
            author: { select: { id: true, name: true } },
        },
        orderBy: { updatedAt: "desc" },
    });

    return res.json({ documents });
});

router.get("/:docId", requireMembership("VIEWER", "workspaceId"), async (req, res) => {
    const document = await prisma.document.findFirst({
        where: {
            id: req.params.docId,
            workspaceId: req.params.workspaceId,
        },
        select: {
            id: true,
            title: true,
            content: true,
            workspaceId: true,
            createdAt: true,
            updatedAt: true,
            author: { select: {id: true, name: true} },
        },
    });

    if(!document) {
        return res.status(404).json({ error: "Document not found" });
    }

    return res.json({ document });
});

router.patch("/:docId", requireMembership("EDITOR", "workspaceId"), async (req, res) => {
    
})

export default router;