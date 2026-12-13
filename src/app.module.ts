import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Logger, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { AppResolver } from './app.resolver.js';
import { HealthController } from './health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { WalletAccountResolver, WalletResolver } from './wallet.resolver.js';
import { WalletService } from './wallet.service.js';

const logger = new Logger('GraphQL');

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: false,
      plugins: [ApolloServerPluginLandingPageDisabled()],
      includeStacktraceInErrorResponses: false,
      formatError: (error, originalError) => {
        if (error.extensions?.code !== 'INTERNAL_SERVER_ERROR') return error;
        logger.error(originalError);
        return new GraphQLError('Internal server error.', {
          path: error.path,
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        }).toJSON();
      },
    }),
    PrismaModule,
  ],
  controllers: [HealthController],
  providers: [
    AppResolver,
    WalletResolver,
    WalletAccountResolver,
    WalletService,
  ],
})
export class AppModule {}
