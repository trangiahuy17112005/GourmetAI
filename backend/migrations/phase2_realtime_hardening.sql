BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'conversations'
      AND column_name = 'last_message_at'
      AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE conversations
      ALTER COLUMN last_message_at TYPE TIMESTAMPTZ
      USING last_message_at AT TIME ZONE 'Asia/Ho_Chi_Minh';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'conversations'
      AND column_name = 'created_at'
      AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE conversations
      ALTER COLUMN created_at TYPE TIMESTAMPTZ
      USING created_at AT TIME ZONE 'Asia/Ho_Chi_Minh';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'messages'
      AND column_name = 'read_at'
      AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE messages
      ALTER COLUMN read_at TYPE TIMESTAMPTZ
      USING read_at AT TIME ZONE 'Asia/Ho_Chi_Minh';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'messages'
      AND column_name = 'created_at'
      AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE messages
      ALTER COLUMN created_at TYPE TIMESTAMPTZ
      USING created_at AT TIME ZONE 'Asia/Ho_Chi_Minh';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'messages'
      AND column_name = 'deleted_at'
      AND data_type = 'timestamp without time zone'
  ) THEN
    ALTER TABLE messages
      ALTER COLUMN deleted_at TYPE TIMESTAMPTZ
      USING deleted_at AT TIME ZONE 'Asia/Ho_Chi_Minh';
  END IF;
END $$;

COMMIT;
