package command

import (
	"os"

	"plaat.fm/app-controller/pkg/config"
	"github.com/opencloud-eu/opencloud/pkg/clihelper"
	"github.com/spf13/cobra"
)

func GetCommands(cfg *config.Config) []*cobra.Command {
	return []*cobra.Command{
		Server(cfg),
		Health(cfg),
		Version(cfg),
	}
}

func Execute(cfg *config.Config) error {
	app := clihelper.DefaultApp(&cobra.Command{
		Use: "app-controller",
		Short: "Fuck knows yet, mate. something for apps.",
	})

	app.AddCommand(GetCommands(cfg)...)
	app.SetArgs(os.Args[1:])

	return app.ExecuteContext(cfg.Context)
}
