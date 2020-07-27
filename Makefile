help:
	@fgrep -h "##" $(MAKEFILE_LIST) | fgrep -v fgrep | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

deploy-partner: ## Copy sources to cast server in dev-partner
	now= date  > ./src/VERSION
	scp -r ./src/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-partner/
	rm ./src/VERSION

deploy-jasmine: ## Copy sources to cast server in dev-jasmine
	now= date  > ./src/VERSION
	scp -r ./src/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-jasmine/
	rm ./src/VERSION

deploy-raiponce: ## Copy sources to cast server in dev-raiponce
	now= date  > ./src/VERSION
	scp -r ./src/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/dev-raiponce/
	rm ./src/VERSION

deploy-qa-partner: ## Copy sources to cast server in qa-partner
	now= date  > ./src/VERSION
	scp -r ./src/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/qa-partner/
	rm ./src/VERSION

