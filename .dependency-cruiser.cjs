module.exports = {
  extends: "./vendor/house-style/.dependency-cruiser.cjs",
  forbidden: [
    {
      name: "plugins-without-features",
      severity: "error",
      comment: "Plugins are registered before the features and know nothing of them.",
      from: { path: "(^|/)plugins/" },
      to: { path: "(^|/)features/" },
    },
    { name: "no-circular", severity: "warn" },
  ],
};
