const { PORT } = require('./config/env');
const app = require('./app');

app.listen(PORT, () => {
  console.log(`Server "Mendadak Outdoor" berjalan di port ${PORT}`);
});
