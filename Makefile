help:
	@fgrep -h "##" $(MAKEFILE_LIST) | fgrep -v fgrep | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

deploy-sample: ## Deploy sample dir on server
	scp -r ./sample/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/

deploy-sid: ## Deploy sid app
	scp -r ./sid/* webteam@download01.ifeelsmart.net:/srv/gcastreceiver/
