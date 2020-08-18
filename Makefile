help:
	@fgrep -h "##" $(MAKEFILE_LIST) | fgrep -v fgrep | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

deploy-partner: ## Copy sources to cast server in dev-partner
	now= date  > ./dist/VERSION
	scp -r ./dist/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-partner/
	rm ./dist/VERSION

deploy-jasmine: ## Copy sources to cast server in dev-jasmine
	now= date  > ./dist/VERSION
	scp -r ./dist/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-jasmine/
	rm ./dist/VERSION

deploy-raiponce: ## Copy sources to cast server in dev-raiponce
	now= date  > ./dist/VERSION
	scp -r ./dist/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-raiponce/
	rm ./dist/VERSION

deploy-qa-partner: ## Copy sources to cast server in qa-partner
	now= date  > ./src/VERSION
	scp -r ./src/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/qa-partner/
	rm ./src/VERSION

