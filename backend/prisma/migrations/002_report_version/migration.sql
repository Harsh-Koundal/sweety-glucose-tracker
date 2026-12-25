ALTER TABLE "User" ADD COLUMN "reportVersion" INTEGER NOT NULL DEFAULT 0;

-- Invalidate within the same transaction even if Redis is offline.
CREATE FUNCTION bump_report_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "User" SET "reportVersion" = "reportVersion" + 1
  WHERE id = COALESCE(NEW."userId", OLD."userId");
  RETURN NULL;
END;
$$;
CREATE TRIGGER reading_changed AFTER INSERT OR UPDATE OR DELETE ON "GlucoseReading"
FOR EACH ROW EXECUTE FUNCTION bump_report_version();
