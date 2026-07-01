import { splitDiffByFile, filterReviewableFiles } from "../src/fetchDiff";

const SAMPLE_DIFF = `diff --git a/src/foo.ts b/src/foo.ts
index 111..222 100644
--- a/src/foo.ts
+++ b/src/foo.ts
@@ -1,1 +1,2 @@
+console.log("hi");
diff --git a/package-lock.json b/package-lock.json
index 333..444 100644
--- a/package-lock.json
+++ b/package-lock.json
@@ -1,1 +1,2 @@
+"lockfile change"
`;

describe("splitDiffByFile", () => {
  it("splits a multi-file diff into per-file chunks", () => {
    const result = splitDiffByFile(SAMPLE_DIFF);
    expect(result).toHaveLength(2);
    expect(result[0].filename).toBe("src/foo.ts");
    expect(result[1].filename).toBe("package-lock.json");
  });

  it("returns an empty array for an empty diff", () => {
    expect(splitDiffByFile("")).toEqual([]);
  });
});

describe("filterReviewableFiles", () => {
  it("drops lockfiles and generated assets, keeps source code", () => {
    const files = splitDiffByFile(SAMPLE_DIFF);
    const result = filterReviewableFiles(files);
    expect(result).toHaveLength(1);
    expect(result[0].filename).toBe("src/foo.ts");
  });

  it("returns an empty array when every file is ignorable (docs-only PR)", () => {
    const files = [{ filename: "README.md", patch: "diff --git a/README.md b/README.md" }];
    expect(filterReviewableFiles(files)).toEqual([]);
  });
});
