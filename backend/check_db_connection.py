from sqlalchemy import text

from app.database import engine


try:
    with engine.connect() as connection:

        database_name = connection.execute(
            text("SELECT DATABASE()")
        ).scalar_one()

        print("Database connection successful!")
        print("Connected database:", database_name)

        result = connection.execute(
            text("SELECT 1")
        ).scalar_one()

        print("Test query result:", result)


except Exception as error:
    print("Database connection failed!")
    print("Error:", error)

    raise