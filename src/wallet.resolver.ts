import {
  Args,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { WalletService } from './wallet.service.js';
import {
  AccountMutationInput,
  AccountTransaction,
  MonthlyStat,
  TransferInput,
  WalletAccount,
  WalletOperation,
  WalletUser,
} from './wallet.types.js';

@Resolver(() => WalletUser)
export class WalletResolver {
  constructor(private readonly wallet: WalletService) {}

  @Query(() => WalletUser, { nullable: true })
  user(@Args('name') name: string) {
    return this.wallet.user(name);
  }

  @ResolveField(() => [WalletAccount])
  accounts(@Parent() user: WalletUser) {
    return this.wallet.accounts(user.id);
  }

  @ResolveField(() => [MonthlyStat])
  monthlyStats(@Parent() user: WalletUser) {
    return this.wallet.monthlyStats(user.id);
  }

  @Mutation(() => WalletOperation)
  deposit(@Args('input') input: AccountMutationInput) {
    return this.wallet.write(
      null,
      input.accountId,
      input.amount,
      input.idempotencyKey,
    );
  }

  @Mutation(() => WalletOperation)
  withdraw(@Args('input') input: AccountMutationInput) {
    return this.wallet.write(
      input.accountId,
      null,
      input.amount,
      input.idempotencyKey,
    );
  }

  @Mutation(() => WalletOperation)
  transfer(@Args('input') input: TransferInput) {
    return this.wallet.write(
      input.fromAccountId,
      input.toAccountId,
      input.amount,
      input.idempotencyKey,
    );
  }
}

@Resolver(() => WalletAccount)
export class WalletAccountResolver {
  constructor(private readonly wallet: WalletService) {}

  @ResolveField(() => [AccountTransaction])
  transactions(
    @Parent() account: WalletAccount,
    @Args('limit', { type: () => Int, defaultValue: 100 }) limit: number,
    @Args('offset', { type: () => Int, defaultValue: 0 }) offset: number,
  ) {
    return this.wallet.transactions(account.id, limit, offset);
  }
}
