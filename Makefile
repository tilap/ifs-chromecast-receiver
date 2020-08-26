help:
	@fgrep -h "##" $(MAKEFILE_LIST) | fgrep -v fgrep | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

deploy-partner: ## Copy dist folder content to cast server in dev-partner folder
	now= date  > ./dist/VERSION
	scp -r ./dist/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-partner/
	rm ./dist/VERSION

deploy-jasmine: ## Copy dist folder content to cast server in dev-jasmine folder
	now= date  > ./dist/VERSION
	scp -r ./dist/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-jasmine/
	rm ./dist/VERSION

deploy-raiponce: ## Copy dist folder content to cast server in dev-raiponce folder
	now= date  > ./dist/VERSION
	scp -r ./dist/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-raiponce/
	rm ./dist/VERSION

deploy-qa-partner: ## Copy dist folder content to cast server in qa-partner folder
	now= date  > ./src/VERSION
	scp -r ./src/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/qa-partner/
	rm ./src/VERSION

