import './typegoose.config';
import 'reflect-metadata';
import {
  ApolloServerPluginLandingPageGraphQLPlayground,
  ApolloServerPluginLandingPageProductionDefault,
} from 'apollo-server-core';
import { ApolloServer } from 'apollo-server-express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { buildSchema } from 'type-graphql';
import { loggingPlugin } from './logger';
import { resolvers } from './modules';
import Context from './type/context';
import authChecker from './utils/authChecker';
import { connectToMongo } from './utils/mongo';

dotenv.config();

async function bootstrap() {
  const schema = await buildSchema({
    resolvers,
    authChecker,
  });

  const app = express();
  app.use(cors());
  app.use('/static', express.static(path.join('./PiOrders')));
  app.use('/static/exports', express.static(path.join('./exports')));
  app.use(cookieParser() as express.RequestHandler);

  // Create the apollo server
  // Apollo server instance
  const server = new ApolloServer({
    schema,
    context: ({ req, res }: Context) => ({ req, res }),
    plugins: [
      process.env.NODE_ENV === 'production'
        ? ApolloServerPluginLandingPageProductionDefault()
        : ApolloServerPluginLandingPageGraphQLPlayground(),
      loggingPlugin,
    ],
  });

  await server.start();
  // apply middleware to server
  // @ts-ignore
  server.applyMiddleware({ app });
  const HOST = '0.0.0.0';
  const PORT = 4000;

  await connectToMongo();
  app.listen({ port: PORT, host: HOST }, () => {});
}

bootstrap();
