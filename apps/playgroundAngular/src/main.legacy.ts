void import('./app-entry.legacy')
  .then(({ bootstrapLegacyEntry }) => bootstrapLegacyEntry())
  .catch((error: unknown) => {
    console.error('Unable to start the Angular playground legacy entry.', error);
  });
