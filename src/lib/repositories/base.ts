import { supabase } from "@/lib/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { RepositoryError, type Result } from "./errors";
import type { DateRange } from "@/lib/schemas";

export type TableName = keyof Database["public"]["Tables"];

export interface QueryOptions {
  orderBy?: { column: string; ascending?: boolean };
  limit?: number;
  offset?: number;
}

export interface DateRangeQueryOptions extends QueryOptions {
  dateColumn: string;
  dateRange: DateRange;
}

export abstract class BaseRepository<
  TRow extends { id: string; user_id: string },
  TCreate,
  TUpdate
> {
  protected readonly tableName: TableName;
  protected readonly client: SupabaseClient<Database>;

  constructor(tableName: TableName) {
    this.tableName = tableName;
    this.client = supabase;
  }

  async findById(id: string, userId: string): Promise<Result<TRow>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return { data: null, error: RepositoryError.notFound(this.tableName, id) };
      }
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findById") };
    }

    return { data: data as unknown as TRow, error: null };
  }

  async findByUserId(userId: string, options?: QueryOptions): Promise<Result<TRow[]>> {
    let query = this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId);

    if (options?.orderBy) {
      query = query.order(options.orderBy.column, { ascending: options.orderBy.ascending ?? false });
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit ?? 50) - 1);
    }

    const { data, error } = await query;

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByUserId") };
    }

    return { data: (data ?? []) as unknown as TRow[], error: null };
  }

  async findByDateRange(
    userId: string,
    dateColumn: string,
    dateRange: DateRange,
    options?: QueryOptions
  ): Promise<Result<TRow[]>> {
    let query = this.client
      .from(this.tableName)
      .select("*")
      .eq("user_id", userId)
      .gte(dateColumn, dateRange.start)
      .lte(dateColumn, dateRange.end);

    if (options?.orderBy) {
      query = query.order(options.orderBy.column, { ascending: options.orderBy.ascending ?? false });
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "findByDateRange") };
    }

    return { data: (data ?? []) as unknown as TRow[], error: null };
  }

  async create(userId: string, input: TCreate): Promise<Result<TRow>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .insert({ user_id: userId, ...input } as never)
      .select()
      .single();

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "create") };
    }

    return { data: data as unknown as TRow, error: null };
  }

  async update(id: string, userId: string, input: TUpdate): Promise<Result<TRow>> {
    const { data, error } = await this.client
      .from(this.tableName)
      .update(input as never)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return { data: null, error: RepositoryError.notFound(this.tableName, id) };
      }
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "update") };
    }

    return { data: data as unknown as TRow, error: null };
  }

  async delete(id: string, userId: string): Promise<Result<void>> {
    const { error } = await this.client
      .from(this.tableName)
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "delete") };
    }

    return { data: undefined, error: null };
  }

  async count(userId: string): Promise<Result<number>> {
    const { count, error } = await this.client
      .from(this.tableName)
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);

    if (error) {
      return { data: null, error: RepositoryError.fromSupabaseError(error, this.tableName, "count") };
    }

    return { data: count ?? 0, error: null };
  }
}
