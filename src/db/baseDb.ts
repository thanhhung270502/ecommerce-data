import { HTTP_ERRORS } from "@reviva-main/reviva-common";
import type { ReferenceExpression, Transaction } from "kysely";

import { db } from "@/db/kysely/database";
import type { DB_TableEnum } from "@/db/kysely/model-fields-enums";
import type { DB } from "@/db/kysely/types";

type SoftDeleteParams = {
    table: DB_TableEnum;
    where: Record<string, string | number | boolean | string[] | number[]>;
};
type SoftDeleteTrxParams = {
    trx: Transaction<DB>;
} & SoftDeleteParams;

type SoftDeleteReturningParams<T> = {
    resultMapper: (result: any) => T;
} & SoftDeleteParams;
type SoftDeleteTrxReturningParams<T> = {
    trx: Transaction<DB>;
    resultMapper: (result: any) => T;
} & SoftDeleteParams;

/**
 * BaseDb class provides common database operations.
 * It includes methods for soft deleting records with optional company and location filtering.
 * @class BaseDb
 */
export class BaseDb {
    async softDelete({ table, where }: SoftDeleteParams): Promise<void> {
        let query = db.updateTable(table).set({
            deleted_at: new Date(),
        });

        query = this.decorateWhere(query, where);

        await query.execute().catch((error) => {
            console.error("Error soft deleting record", error);
            throw new HTTP_ERRORS.SERVER_ERROR(
                `Failed to delete from ${table} due to database error.`
            );
        });
    }

    async softDeleteTrx({ trx, table, where }: SoftDeleteTrxParams): Promise<void> {
        let query = trx.updateTable(table).set({
            deleted_at: new Date(),
        });

        query = this.decorateWhere(query, where);

        await query.execute().catch((error) => {
            console.error("Error soft deleting record", error);
            throw new HTTP_ERRORS.SERVER_ERROR(
                `Failed to delete from ${table} due to database error.`
            );
        });
    }

    async softDeleteReturning<T>({
        table,
        where,
        resultMapper,
    }: SoftDeleteReturningParams<T>): Promise<T | undefined> {
        let query = db.updateTable(table).set({
            deleted_at: new Date(),
        });

        query = this.decorateWhere(query, where);

        const result = await query
            .returningAll()
            .executeTakeFirst()
            .catch((error) => {
                console.error("Error soft deleting record", error);
                throw new HTTP_ERRORS.SERVER_ERROR(
                    `Failed to delete from ${table} due to database error.`
                );
            });

        return result && resultMapper(result);
    }

    async softDeleteReturningArray<T>({
        table,
        where,
        resultMapper,
    }: SoftDeleteReturningParams<T>): Promise<T[] | undefined> {
        let query = db.updateTable(table).set({
            deleted_at: new Date(),
        });

        query = this.decorateWhere(query, where);

        const result = await query
            .returningAll()
            .execute()
            .catch((error) => {
                console.error("Error soft deleting record", error);
                throw new HTTP_ERRORS.SERVER_ERROR(
                    `Failed to delete from ${table} due to database error.`
                );
            });

        if (!result || !result.length) {
            return undefined;
        }

        return result.map((item) => resultMapper(item));
    }

    async softDeleteTrxReturning<T>({
        trx,
        table,
        resultMapper,
        where,
    }: SoftDeleteTrxReturningParams<T>): Promise<T | undefined> {
        let query = trx.updateTable(table).set({
            deleted_at: new Date(),
        });

        query = this.decorateWhere(query, where);

        const result = await query
            .returningAll()
            .executeTakeFirst()
            .catch((error) => {
                console.error("Error soft deleting record", error);
                throw new HTTP_ERRORS.SERVER_ERROR(
                    `Failed to delete from ${table} due to database error.`
                );
            });

        return result && resultMapper(result);
    }

    async softDeleteTrxReturningArray<T>({
        trx,
        table,
        resultMapper,
        where,
    }: SoftDeleteTrxReturningParams<T>): Promise<T[]> {
        let query = trx.updateTable(table).set({
            deleted_at: new Date(),
        });

        query = this.decorateWhere(query, where);

        const result = await query
            .returningAll()
            .execute()
            .catch((error) => {
                console.error("Error soft deleting record", error);
                throw new HTTP_ERRORS.SERVER_ERROR(
                    `Failed to delete from ${table} due to database error.`
                );
            });

        if (!result || !result.length) {
            return [];
        }

        return result.map((item) => resultMapper(item));
    }

    private decorateWhere(
        query: any,
        whereColumnValue: Record<string, string | number | boolean | string[] | number[]>
    ): any {
        Object.entries(whereColumnValue).forEach(([key, value]) => {
            if (Array.isArray(value)) {
                query = query.where(key as ReferenceExpression<DB, DB_TableEnum>, "in", value);
            } else {
                query = query.where(key as ReferenceExpression<DB, DB_TableEnum>, "=", value);
            }
        });

        return query;
    }
}
