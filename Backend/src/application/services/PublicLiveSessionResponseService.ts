import { LiveSession } from "../../domain/entities/LiveSession";

import { User } from "../../domain/entities/User";

import { Category } from "../../domain/entities/Category";

import { IUserRepository } from "../../domain/repositories/userRepositories/IUserRepository";

import { ICategoryRepository } from "../../domain/repositories/courseRepositories/ICategoryRepository";

import { IStorageService } from "../interfaces/storage/IStorageService";

import { IPublicLiveSessionResponseService } from "../interfaces/liveSession/IPublicLiveSessionResponseService";

import { PublicLiveSessionResponseDTO } from "../dtos/liveSessions/PublicLiveSessionResponseDTO";

import { PublicLiveSessionResponseMapper } from "../mappers/PublicLiveSessionResponseMapper";

export class PublicLiveSessionResponseService
    implements IPublicLiveSessionResponseService {

    constructor(

        private readonly _userRepository:
            IUserRepository,

        private readonly _categoryRepository:
            ICategoryRepository,

        private readonly _storageService:
            IStorageService,

    ) { }

    async toDTO(
        session: LiveSession,
    ): Promise<PublicLiveSessionResponseDTO> {

        const responses =
            await this.toDTOList([session]);

        return responses[0];
    }

    async toDTOList(
        sessions: LiveSession[],
    ): Promise<PublicLiveSessionResponseDTO[]> {

        if (sessions.length === 0) {
            return [];
        }

        const teacherIds = [
            ...new Set(
                sessions.map(
                    (session) => session.teacherId,
                ),
            ),
        ];

        const categoryIds = [
            ...new Set(
                sessions.map(
                    (session) => session.categoryId,
                ),
            ),
        ];

        const [teachers, categories] =
            await Promise.all([

                this._userRepository.findByIds(
                    teacherIds,
                ),

                this._categoryRepository.findByIds(
                    categoryIds,
                ),

            ]);

        const teacherMap =
            this.createTeacherMap(teachers);

        const categoryMap =
            this.createCategoryMap(categories);

        const mediaUrlCache =
            new Map<string, Promise<string | null>>();

        return Promise.all(

            sessions.map(async (session) => {

                const teacher =
                    teacherMap.get(
                        session.teacherId,
                    );

                const category =
                    categoryMap.get(
                        session.categoryId,
                    );

                const [
                    thumbnailUrl,
                    teacherProfileImageUrl,
                ] = await Promise.all([

                    this.resolveMediaUrl(
                        session.thumbnailKey,
                        mediaUrlCache,
                    ),

                    this.resolveMediaUrl(
                        teacher?.avatar,
                        mediaUrlCache,
                    ),

                ]);

                return PublicLiveSessionResponseMapper
                    .toDTO(session, {
                        teacher,
                        category,
                        thumbnailUrl,
                        teacherProfileImageUrl,
                    });

            }),

        );
    }

    private createTeacherMap(
        teachers: User[],
    ): Map<string, User> {

        const teacherMap =
            new Map<string, User>();

        for (const teacher of teachers) {

            if (teacher.id) {

                teacherMap.set(
                    teacher.id,
                    teacher,
                );
            }
        }

        return teacherMap;
    }

    private createCategoryMap(
        categories: Category[],
    ): Map<string, Category> {

        const categoryMap =
            new Map<string, Category>();

        for (const category of categories) {

            if (category.categoryId) {

                categoryMap.set(
                    category.categoryId,
                    category,
                );
            }
        }

        return categoryMap;
    }

    private resolveMediaUrl(
        key: string | undefined,

        cache: Map<
            string,
            Promise<string | null>
        >,

    ): Promise<string | null> {

        if (!key) {
            return Promise.resolve(null);
        }

        // Existing externally hosted avatars,
        // such as Google profile images.

        if (key.startsWith("https://")) {
            return Promise.resolve(key);
        }

        const cachedUrl = cache.get(key);

        if (cachedUrl) {
            return cachedUrl;
        }

        const urlPromise =
            this._storageService
                .generateDownloadUrl(key);

        cache.set(key, urlPromise);

        return urlPromise;
    }
}