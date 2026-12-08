const serverless = require('../../backend/node_modules/serverless-http');
const app = require('../../backend/src/app');

const handler = serverless(app);

module.exports.handler = async (event, context) => {
  if (event.path && event.path.startsWith('/.netlify/functions/api')) {
    event.path = event.path.replace(/^\/\.netlify\/functions\/api/, '') || '/';
  }
  return handler(event, context);
};
