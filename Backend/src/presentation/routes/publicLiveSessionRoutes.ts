import { Router } from "express";

import type { RouteDependencies } from "./routeDependencies";

import { validate } from "../middlewares/validationMiddleware";

import {

    getPublishedLiveSessionsSchema,

    getPublishedLiveSessionByIdSchema,

} from "../../shared/schema/liveSession/publicLiveSessionSchema";

export const createPublicLiveSessionRoutes = (

    dependencies: Pick<
        RouteDependencies,
        "publicLiveSessions"
    >,

) => {

    const router = Router();

    const {
        publicLiveSessions,
    } = dependencies;

    // ============================================
    // PUBLIC LIVE SESSION DISCOVERY
    // ============================================

    router.get("/", validate(getPublishedLiveSessionsSchema,),
        publicLiveSessions.getPublished.handle.bind(publicLiveSessions.getPublished,),);

    // ============================================
    // PUBLIC LIVE SESSION DETAILS
    // ============================================

    router.get("/:liveSessionId", validate(getPublishedLiveSessionByIdSchema,),
        publicLiveSessions.getPublishedById.handle.bind(publicLiveSessions.getPublishedById,),);

    return router;
};