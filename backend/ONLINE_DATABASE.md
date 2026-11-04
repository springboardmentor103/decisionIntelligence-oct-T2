# Shared online database

The backend can use a hosted PostgreSQL database so teammates running the app
can work with the same data. Neon is a simple managed option with a free plan;
check its current limits before creating a project.

## Create the database

1. Create a PostgreSQL project in Neon and keep the project private.
2. Copy the database host, database name, username, and password from the
   connection details. Use the pooled connection endpoint only if your hosting
   provider recommends it for your app.
3. Do not commit the password or put it in this repository.

## Run the backend against it

Set these environment variables on each teammate's machine, using the values
from the database connection details:

```sh
export SPRING_PROFILES_ACTIVE=prod
export DB_URL='jdbc:postgresql://<HOST>:5432/<DATABASE>?sslmode=require'
export DB_USERNAME='<USERNAME>'
export DB_PASSWORD='<PASSWORD>'
```

Then, from `backend/`, start the app:

```sh
./mvnw spring-boot:run
```

On Windows PowerShell, set the same variables with `$env:NAME="value"` and run
`.\mvnw.cmd spring-boot:run`.

The first startup runs the existing Flyway migrations and creates the schema.
Every teammate needs to use the same hosted database connection details for
their local app to see the shared data. Keep credentials in local environment
variables or a team-approved secret manager, not in source control or chat.
Anyone with the database credentials can read and change its data, so share
them only with trusted teammates. The new hosted database starts empty; moving
existing records from a local database requires a separate data export/import.

The application currently defaults to the local MySQL development profile.
Setting `SPRING_PROFILES_ACTIVE=prod` switches it to the PostgreSQL settings
above; each teammate can return to local MySQL by omitting that variable.
