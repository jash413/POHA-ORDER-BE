import { setGlobalOptions, Severity } from '@typegoose/typegoose';

setGlobalOptions({
  options: {
    allowMixed: Severity.ALLOW,
  },
});
