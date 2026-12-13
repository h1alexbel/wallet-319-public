import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class WalletUser {
  id!: number;

  @Field()
  name!: string;
}

@ObjectType()
export class WalletAccount {
  @Field(() => ID)
  id!: number;

  @Field()
  currency!: string;

  @Field()
  balance!: string;

  @Field()
  available!: string;
}

@ObjectType()
export class AccountTransaction {
  @Field()
  amount!: string;

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class MonthlyStat {
  @Field()
  month!: string;

  @Field()
  currency!: string;

  @Field()
  income!: string;

  @Field()
  expense!: string;

  @Field(() => Int)
  count!: number;
}

@InputType({ isAbstract: true })
abstract class WalletMutationInput {
  @Field()
  amount!: string;

  @Field()
  idempotencyKey!: string;
}

@InputType()
export class AccountMutationInput extends WalletMutationInput {
  @Field(() => ID)
  accountId!: string;
}

@InputType()
export class TransferInput extends WalletMutationInput {
  @Field(() => ID)
  fromAccountId!: string;

  @Field(() => ID)
  toAccountId!: string;
}

@ObjectType()
export class WalletOperation {
  @Field(() => ID)
  id!: number;
}
