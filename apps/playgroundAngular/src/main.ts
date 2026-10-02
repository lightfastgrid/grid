void import('./app-entry')
  .then(({ bootstrapDefaultEntry }) => bootstrapDefaultEntry())
  .catch((error: unknown) => {
    console.error('Unable to start the Angular playground default entry.', error);
  });
