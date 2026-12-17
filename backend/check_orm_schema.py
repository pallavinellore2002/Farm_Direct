
from sqlalchemy import inspect

from app.database import Base, engine

# Import all models so SQLAlchemy registers their metadata
import app.models


# Create an inspector for the existing MySQL database
inspector = inspect(engine)

# Get all table names from MySQL
database_tables = set(inspector.get_table_names())

# Get all table names registered in SQLAlchemy
orm_tables = set(Base.metadata.tables.keys())


print("DATABASE TABLES:")
print(sorted(database_tables))

print("\nORM MODEL TABLES:")
print(sorted(orm_tables))


# Compare database tables with ORM model tables
if database_tables == orm_tables:
    print("\nSUCCESS: All database tables have ORM models.")
else:
    print("\nERROR: Database and ORM table names do not match.")

    print("Missing ORM models:", sorted(database_tables - orm_tables))
    print("Extra ORM models:", sorted(orm_tables - database_tables))


# Compare columns in each table
print("\nCOLUMN VERIFICATION:")

all_columns_match = True

for table_name in sorted(orm_tables):

    database_columns = {
        column["name"]
        for column in inspector.get_columns(table_name)
    }

    orm_columns = set(
        Base.metadata.tables[table_name].columns.keys()
    )

    if database_columns == orm_columns:
        print(f"{table_name}: MATCH")
    else:
        all_columns_match = False

        print(f"{table_name}: MISMATCH")
        print("Missing ORM columns:", sorted(database_columns - orm_columns))
        print("Extra ORM columns:", sorted(orm_columns - database_columns))


if database_tables == orm_tables and all_columns_match:
    print("\nSUCCESS: All 8 tables and their column names match!")
else:
    print("\nVERIFICATION FAILED: Please review the mismatches.")
