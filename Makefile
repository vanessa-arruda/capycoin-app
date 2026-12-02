BACKEND := uv run --directory app-backend

DB_CONTAINER := capycoin-postgres
DB_IMAGE := docker.io/library/postgres:17
DB_PORT ?= 5432
IMAGE ?= capycoin-be:latest
# The images are public, so podman gets an empty auth file. Otherwise podman build, pull and
# create run every credential helper in ~/.docker/config.json (such as gcloud).
NO_AUTH := $(CURDIR)/.podman-no-auth.json
export REGISTRY_AUTH_FILE := $(NO_AUTH)
$(shell [ -f $(NO_AUTH) ] || echo '{}' > $(NO_AUTH))

be-install:
	uv sync --directory app-backend

be-dev:
	$(BACKEND) uvicorn main:app --reload

be-format:
	$(BACKEND) black .

be-lint:
	$(BACKEND) flake8 .

be-migrate:
	$(BACKEND) alembic upgrade head

be-seed:
	$(BACKEND) python -m scripts.seed

be-test:
	$(BACKEND) pytest

be-image:
	podman build --format docker -f app-backend/Containerfile -t $(IMAGE) app-backend

be-db-up:
	podman container exists $(DB_CONTAINER) || podman create --name $(DB_CONTAINER) \
		-e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=capycoin \
		-p 127.0.0.1:$(DB_PORT):5432 -v capycoin-pgdata:/var/lib/postgresql/data $(DB_IMAGE)
	podman start $(DB_CONTAINER)
	until podman exec $(DB_CONTAINER) pg_isready -U postgres -q; do sleep 1; done

be-db-down:
	podman stop $(DB_CONTAINER)

FRONTEND := npm --prefix app-frontend run
OPENAPI_TS := openapi-typescript@7.13.0

fe-install:
	npm --prefix app-frontend install

fe-dev:
	$(FRONTEND) web

fe-api-types:
	$(BACKEND) python -c "import json, main; print(json.dumps(main.app.openapi()))" > app-frontend/openapi.json
	cd app-frontend && npx --yes $(OPENAPI_TS) openapi.json -o src/api/schema.d.ts
	rm app-frontend/openapi.json

fe-test:
	$(FRONTEND) test

fe-lint:
	$(FRONTEND) lint
	$(FRONTEND) typecheck

fe-e2e:
	$(FRONTEND) e2e

fe-build:
	$(FRONTEND) build

# The whole app in containers (compose.yaml): http://localhost:8080
up:
	podman compose build
	podman compose up -d --force-recreate

down:
	podman compose down

logs:
	podman compose logs -f backend web

up-seed:
	podman compose exec backend python -m scripts.seed
