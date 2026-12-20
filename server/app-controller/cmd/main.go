package main

import (
	"fmt"
	"os"

	"plaat.fm/app-controller/pkg/command"
	"plaat.fm/app-controller/pkg/config/defaults"
)

func main() {
	if err := command.Execute(defaults.DefaultConfig()); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
