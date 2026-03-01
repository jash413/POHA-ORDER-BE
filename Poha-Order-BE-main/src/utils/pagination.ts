import { Document, Model, PopulateOptions } from 'mongoose';
import { Field, Int, ObjectType } from 'type-graphql';

interface PaginationArgs {
  page?: number;
  perPage?: number;
  sort?: Record<string, 1 | -1>;
}

@ObjectType()
export class PaginationInfo {
  @Field(() => Int)
  totalItems: number;
}

interface PaginatedResult<T> {
  items: T[];
  paginationInfo: PaginationInfo;
}

async function paginate<T extends Document>(
  model: Model<T>,
  { page = 1, perPage = 10 }: PaginationArgs,
  query: any = {},
  sort: any = {},
  populate: PopulateOptions | PopulateOptions[] = []
): Promise<PaginatedResult<T>> {
  const skip = (page - 1) * perPage;

  const [items, totalItems] = await Promise.all([
    model
      .find(query)
      .sort(sort)
      .skip(skip)
      .limit(perPage)
      .populate(populate)
      .exec(),
    model.countDocuments(query).exec(),
  ]);

  return {
    items,
    paginationInfo: {
      totalItems,
    },
  };
}

export default paginate;
