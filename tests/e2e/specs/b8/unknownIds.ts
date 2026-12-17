/** The unknown campaign ids of K4. */
export const unknownIds = [
  { name: "an unknown id", id: "xyz" },
  { name: "an id with a trailing dot, as from a link at the end of a sentence", id: "milo-vaccines." },
  { name: "an id in capital letters", id: "MILO-VACCINES" },
  // No dot in these two ids: the trailing dot test above covers a dot.
  { name: "an id with HTML and a script", id: encodeURIComponent('<img src=x onerror="alert(1)"><script>alert(2)</script>') },
  { name: "an id with an encoded slash", id: encodeURIComponent("milo/vaccines") },
  { name: "a Unicode id", id: encodeURIComponent("kucing-✓-ü") },
  { name: "an id of 3000 characters", id: "x".repeat(3000) },
];
