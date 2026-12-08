// ============================================
// USE CASES
// ============================================

import { AddToWishlistUseCase } from "../../application/use-cases/wishlist/AddToWishlistUseCase";

import { RemoveFromWishlistUseCase } from "../../application/use-cases/wishlist/RemoveFromWishlistUseCase";

import { GetMyWishlistUseCase } from "../../application/use-cases/wishlist/GetMyWishlistUseCase";

import { GetWishlistStatusUseCase } from "../../application/use-cases/wishlist/GetWishlistStatusUseCase";

// ============================================
// CONTROLLERS
// ============================================

import { AddToWishlistController } from "../../presentation/controllers/wishlist/AddToWishlistController";

import { RemoveFromWishlistController } from "../../presentation/controllers/wishlist/RemoveFromWishlistController";

import { GetMyWishlistController } from "../../presentation/controllers/wishlist/GetMyWishlistController";

import { GetWishlistStatusController } from "../../presentation/controllers/wishlist/GetWishlistStatusController";

// ============================================
// REPOSITORIES
// ============================================

import {
    wishlistRepository,
    courseRepository,
    enrollmentRepository,
} from "./repositoryDependencies";

// ============================================
// SHARED SERVICES
// ============================================

import { courseResponseService } from "./courseDependencies";

// ============================================
// ADD TO WISHLIST
// ============================================

const addToWishlistUseCase =
    new AddToWishlistUseCase(
        wishlistRepository,
        courseRepository,
        enrollmentRepository,
    );

// ============================================
// REMOVE FROM WISHLIST
// ============================================

const removeFromWishlistUseCase =
    new RemoveFromWishlistUseCase(
        wishlistRepository,
    );

// ============================================
// GET MY WISHLIST
// ============================================

const getMyWishlistUseCase =
    new GetMyWishlistUseCase(
        wishlistRepository,
        courseRepository,
        enrollmentRepository,
        courseResponseService,
    );

// ============================================
// GET WISHLIST STATUS
// ============================================

const getWishlistStatusUseCase =
    new GetWishlistStatusUseCase(
        wishlistRepository,
    );

// ============================================
// CONTROLLERS
// ============================================

export const wishlistControllers = {

    add: new AddToWishlistController(
        addToWishlistUseCase,
    ),

    remove: new RemoveFromWishlistController(
        removeFromWishlistUseCase,
    ),

    getMine: new GetMyWishlistController(
        getMyWishlistUseCase,
    ),

    getStatus: new GetWishlistStatusController(
        getWishlistStatusUseCase,
    ),
};