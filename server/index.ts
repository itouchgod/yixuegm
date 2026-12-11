import app from './app.js';

const port = Number(process.env.PORT ?? 8787);
app.listen(port, '127.0.0.1', () => {
  console.log(`易学天机 API http://127.0.0.1:${port}`);
});
