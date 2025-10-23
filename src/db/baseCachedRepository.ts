import { ONE_MONTH_IN_MS } from "@reviva-main/reviva-common";

import type { CustomKeyspace, DefaultKeyspace } from "@/redis/constant/defaultKeyspace";
import { ManagedRedisClient } from "@/redis/managedRedisClient";
import redisClient from "@/redis/redisClient";

/**
 * Base class for repository decorators that add caching functionality.
 *
 * **GOAL:**
 * - We don't want to invalidate list bookableServices cache for UrbanAllure when Reviva adds a new bookable service.
 * - We want to invalidate all functions related to list Reviva's bookableServices when Reviva adds a new bookable service, no matter the functions with different parameters.
 *
 * The caching mechanism works by:
 * - Using Redis hash structures to store cached data
 * - Creating cache keys based on function names and parameters
 * - Automatically fetching from the repository when data isn't in cache
 * - Providing methods to invalidate cache entries when data changes
 *
 * @example BookableService caching implementation
 *  Cache structure in Redis:
 *   - Key: bookableServices::bookableServicesList:companyId
 *   - Fields: functionName:param1:param2:... -> serialized result
 *  -> Example field: getBookableServicesByBaseProductIds:companyId:baseProductIds:locationIds
 *  @see BookableServiceDb.getBookableServicesByBaseProductIds
 *
 *
 * When a bookable service is added, updated, or deleted, the cache is invalidated
 * for all related listing functions to ensure data consistency.
 *
 * ```typescript
 * class BookableServiceCachedDb extends BaseCachedDb<BookableServiceDb> {
 *   constructor(repository: BookableServiceDb) {
 *     super(repository, DefaultKeyspace.BOOKABLE_SERVICES);
 *   }
 *
 *   async getBookableServicesByBaseProductIds(companyId: string, baseProductIds: number[], locationIds: number[]) {
 *     const key = this.buildCacheKey(BookableServicesKeyspace.LIST, companyId);
 *     return this.getCachedOrFetch(
 *       key,
 *       [companyId, baseProductIds, locationIds],
 *       () => this.repository.getBookableServicesByBaseProductIds(companyId, baseProductIds, locationIds)
 *     );
 *   }
 * }
 * ```
 */
export abstract class BaseCachedDb<T> {
    protected managedRedis: ManagedRedisClient;
    protected defaultExpirationSeconds: number;
    protected defaultKeySpace: DefaultKeyspace;

    constructor(
        protected readonly repository: T,
        keyspace: DefaultKeyspace,
        defaultExpirationSeconds: number = ONE_MONTH_IN_MS
    ) {
        this.managedRedis = new ManagedRedisClient(redisClient, keyspace);
        this.defaultExpirationSeconds = defaultExpirationSeconds;
        this.defaultKeySpace = keyspace;
    }

    /**
     * Get a value from cache or fetch from repository if not cached
     * @param key The cache key
     * @param field The hash field to store the value under
     * @param fetchFromRepository Function to fetch data from repository if not in cache
     * @returns The cached or fetched value
     */
    protected async getCachedOrFetch<R>(
        key: string,
        params: any[],
        fetchFromRepository: () => Promise<R>
    ): Promise<R> {
        const field = params
            .map((param) => {
                if (typeof param === "object") {
                    return JSON.stringify(param);
                }
                return String(param);
            })
            .join(":");

        const cachedValue = await this.managedRedis.hmget<R>(key, field);

        if (cachedValue !== undefined) {
            console.info(`Cache hit for ${key}:${field}`);
            return cachedValue;
        }

        const value = await fetchFromRepository();
        console.info(`Cache miss for ${key}:${field}`);

        await this.managedRedis.hmset(key, field, value);

        return value;
    }

    /**
     * Get a value from cache only, without fetching from repository. Not recommended unless there is a good reason.
     * @param key The cache key
     * @param params The parameters to build the cache key
     * @returns The cached value or undefined if not found
     */
    protected async getCachedIfExists<R>(key: string, params: any[]): Promise<R | undefined> {
        const field = params
            .map((param) => {
                if (typeof param === "object") {
                    return JSON.stringify(param);
                }
                return String(param);
            })
            .join(":");

        const cachedValue = await this.managedRedis.hmget<R>(key, field);

        if (cachedValue !== undefined) {
            console.info(`Cache hit for ${key}:${field}`);
            return cachedValue;
        }

        return undefined;
    }

    /**
     * Invalidate a cache key
     * @param key The cache key to invalidate
     */
    protected async invalidateCache(key: string): Promise<void> {
        await this.managedRedis.delete(key);
    }

    /**
     * Builds a Redis cache key by combining a custom keyspace with additional parameters.
     *
     * The resulting key follows the format: `keyspace:param1:param2:...`
     * When used with ManagedNodeRedis, the final Redis key will be: `DefaultKeyspace::keyspace:param1:param2:...`
     *
     * This method creates unique cache keys for different function calls with different parameters,
     * allowing for granular caching and targeted cache invalidation.
     *
     * @param keyspace - A custom keyspace that categorizes the cache entry (e.g., LIST, DETAIL)
     * @param params - Additional parameters that differentiate between different function calls
     *                 with the same keyspace (e.g., companyId, userId, etc.)
     * @returns A string representing the complete cache key
     *
     * @example
     * // For a bookable services list for a specific company:
     * buildCacheKey(BookableServicesKeyspace.LIST, "company123")
     * // Result: "LIST:company123"
     * // Final Redis key: "BOOKABLE_SERVICES::LIST:company123"
     *
     * @example
     * // For different companies with the same function:
     * buildCacheKey(BookableServicesKeyspace.LIST, "UrbanAllureCompanyId")
     * // Result: "LIST:UrbanAllureCompanyId"
     *
     * buildCacheKey(BookableServicesKeyspace.LIST, "RevivaCompanyId")
     * // Result: "LIST:RevivaCompanyId"
     */
    protected buildCacheKey = (keyspace: CustomKeyspace, ...params): string => {
        return `${keyspace}:${params.join(":")}`;
    };
}
