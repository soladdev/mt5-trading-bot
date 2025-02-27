import { Prisma } from '@prisma/client';
import prisma from '../../lib/db';
import { DEFAULT_QUERY_LIMIT, MAX_QUERY_LIMIT } from '../constants';
import { transformToBoolean } from '../methods';

interface NftQueryParams {
  search?: string;
  filter?: { [key: string]: any };
  sort?: {
    field: keyof Prisma.NftOrderByWithRelationInput;
    direction: 'asc' | 'desc';
  };
  select?: Prisma.NftSelect;
  page?: number;
  pageSize?: number;
}

export class WhereClauseNFT {
  private whereClause: Prisma.NftWhereInput = {};
  private orderBy: Prisma.NftOrderByWithRelationInput = {};
  private select?: Prisma.NftSelect;

  constructor(private queryParams: NftQueryParams) {
    this.buildWhereClause();
    this.buildOrderBy();
    this.select = transformToBoolean(this.queryParams.select);
  }

  private buildWhereClause() {
    if (this.queryParams.search) {
      const searchTerms = this.queryParams.search.split(' ');
      this.whereClause.OR = searchTerms.map(term => ({
        name: { contains: term, mode: 'insensitive' },
        mint: { contains: term, mode: 'insensitive' },
      }));
    }

    if (this.queryParams.filter) {
      Object.entries(this.queryParams.filter).forEach(([key, value]) => {
        const filter: any = {}; // Temporarily use `any` to avoid TypeScript errors during assignment
        if (typeof value === 'object' && value !== null) {
          if ('gte' in value || 'lte' in value) {
            // Ensure only to assign properties that exist
            if ('gte' in value) filter.gte = value.gte;
            if ('lte' in value) filter.lte = value.lte;
          } else {
            // For other cases, directly use the value if it matches expected types
            Object.assign(filter, value);
          }
        } else {
          // For values that are directly assignable (e.g., strings, numbers)
          filter.equals = value; // Use the `equals` filter for direct value comparisons
        }

        // Assign the constructed filter object to the appropriate key
        if (this.isValidKey(key)) {
          this.whereClause[key as keyof Prisma.NftWhereInput] = filter;
        }
      });
    }
  }

  private isValidKey(key: string): boolean {
    // Example validation function, customize based on actual data model fields
    const validKeys: Array<keyof Prisma.NftWhereInput> = [
      'name',
      'mint',
      'rank',
      'createdAt',
    ]; // example fields
    return validKeys.includes(key as keyof Prisma.NftWhereInput);
  }
  private buildOrderBy() {
    if (this.queryParams.sort) {
      this.orderBy = {
        [this.queryParams.sort.field]: this.queryParams.sort.direction,
      };
    }
  }

  async exec(): Promise<{
    documents: any[];
    currentPage: number;
    nextPage: number | null;
    prevPage: number | null;
  }> {
    const maxPageSize = MAX_QUERY_LIMIT;
    const minPageSize = DEFAULT_QUERY_LIMIT;
    const pageSize = this.queryParams.pageSize
      ? Math.min(this.queryParams.pageSize, maxPageSize)
      : minPageSize;
    const currentPage =
      parseInt(this.queryParams?.page?.toString() || '1', 10) || 1;

    const documents = await prisma.nft.findMany({
      where: this.whereClause,
      orderBy: this.orderBy,
      skip: (currentPage - 1) * pageSize,
      take: pageSize + 1, // Fetch one extra record to determine if there is a next page
      ...(this.select && Object.keys(this.select).length > 0
        ? { select: this.select }
        : {}),
    });

    const hasNextPage = documents.length > pageSize;

    // Remove the extra record if there is a next page
    if (hasNextPage) {
      documents.pop();
    }

    const nextPage = hasNextPage
      ? parseInt(currentPage.toString(), 10) + 1
      : null;
    const prevPage =
      currentPage > 1 ? parseInt(currentPage.toString(), 10) - 1 : null;

    return {
      documents,
      currentPage,
      nextPage,
      prevPage,
    };
  }
}
