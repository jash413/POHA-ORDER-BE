import { ApolloServerPlugin } from 'apollo-server-plugin-base';
import { GraphQLRequestContext } from 'apollo-server-types';
import { blueBright, gray } from 'colorette';
import dayjs from 'dayjs';
import fs from 'fs';
import { GraphQLError } from 'graphql';
import path from 'path';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

// Ensure logs directory exists
const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const logFormat = winston.format.printf(
  ({ timestamp, level, message, ...meta }) => {
    const metaString = Object.keys(meta).length
      ? JSON.stringify(meta, null, 2)
      : '';
    return `[${level}] ${dayjs(timestamp).format('YYYY-MM-DD HH:mm:ss')} ${message} ${metaString}`;
  }
);

const logger = winston.createLogger({
  exitOnError: false,
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    // Console transport with colors
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaString = Object.keys(meta).length
            ? JSON.stringify(meta, null, 2)
            : '';
          return `[${level}] ${gray(dayjs(timestamp).format('HH:mm:ss'))} ${blueBright(message)} ${metaString}`;
        })
      ),
    }),
    // Daily Rotate File transport
    new DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '60d', // Keep logs for 2 months (60 days)
      auditFile: 'logs/audit.json', // Track log rotation
      frequency: '24h', // Create new file every 24 hours
      createSymlink: true, // Create symbolic link to current day's log
      symlinkName: 'combined-current.log', // Name of the symbolic link
      extension: '.log',
      utc: true, // Use UTC time for consistency
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
        winston.format.uncolorize(),
        logFormat
      ),
    }),
  ],
});

const loggingPlugin: ApolloServerPlugin = {
  async requestDidStart() {
    const startTime = Date.now();

    return {
      async didResolveOperation(ctx: GraphQLRequestContext<any>) {
        try {
          const operationName = ctx.operationName || 'unnamed operation';
          if (operationName !== 'IntrospectionQuery') {
            logger.info('GraphQL Operation Started', {
              operation: operationName,
              variables: ctx.request.variables || {},
              query: ctx.request.query,
            });
          }
        } catch (error) {
          logger.error('Error logging operation', error);
        }
      },

      async willSendResponse(ctx: GraphQLRequestContext<any>) {
        try {
          const duration = Date.now() - startTime;
          const operationName = ctx.operationName || 'unnamed operation';
          if (operationName !== 'IntrospectionQuery' && ctx.response) {
            logger.info('GraphQL Operation Completed', {
              operation: operationName,
              duration: `${duration}ms`,
              data: ctx.response.data || null,
            });
          }
        } catch (error) {
          logger.error('Error logging response', error);
        }
      },

      async didEncounterErrors(ctx: GraphQLRequestContext<any>) {
        try {
          const errors = ctx.errors || [];
          errors.forEach((error: GraphQLError) => {
            logger.error('GraphQL Error', {
              operation: ctx.operationName || 'unnamed operation',
              message: error.message,
              path: error.path,
              code: error.extensions?.code,
              stack: error.stack,
            });
          });
        } catch (error) {
          logger.error('Error logging GraphQL error', error);
        }
      },
    };
  },
};

export { logger, loggingPlugin };
