package config

// HLS is video streaming via the ?hls= query parameter on a DAV path.
type HLS struct {
	Disable bool `yaml:"disable" env:"OC_DISABLE_HLS;WEBDAV_DISABLE_HLS" desc:"Disable HLS video streaming. Separate from WEBDAV_DISABLE_PREVIEWS." introductionVersion:"8.1.0"`

	FfmpegBinary  string `yaml:"ffmpeg_binary" env:"WEBDAV_HLS_FFMPEG_BINARY" desc:"Path to the ffmpeg binary." introductionVersion:"8.1.0"`
	FfprobeBinary string `yaml:"ffprobe_binary" env:"WEBDAV_HLS_FFPROBE_BINARY" desc:"Path to the ffprobe binary." introductionVersion:"8.1.0"`

	Concurrency   int `yaml:"concurrency" env:"WEBDAV_HLS_CONCURRENCY" desc:"How many ffmpeg runs may happen at once. Over the limit answers 429." introductionVersion:"8.1.0"`
	ThreadsPerJob int `yaml:"threads_per_job" env:"WEBDAV_HLS_THREADS_PER_JOB" desc:"How many threads one ffmpeg run may use." introductionVersion:"8.1.0"`

	SegmentDuration  string `yaml:"segment_duration" env:"WEBDAV_HLS_SEGMENT_DURATION" desc:"Target length of one segment, e.g. 4s. Changing it retires every cached segment." introductionVersion:"8.1.0"`
	MaxInputFileSize string `yaml:"max_input_file_size" env:"WEBDAV_HLS_MAX_INPUT_FILE_SIZE" desc:"Maximum source file size HLS is offered for, e.g. 20GB." introductionVersion:"8.1.0"`
	Timeout          string `yaml:"timeout" env:"WEBDAV_HLS_TIMEOUT" desc:"Timeout for one request: a probe, a keyframe index or one segment run." introductionVersion:"8.1.0"`

	AdditionalSourceTypes []string `yaml:"additional_source_types" env:"OC_HLS_ADDITIONAL_SOURCE_TYPES;WEBDAV_HLS_ADDITIONAL_SOURCE_TYPES" desc:"Additional mime types HLS is attempted for." introductionVersion:"8.1.0"`

	CacheBackend string `yaml:"cache_backend" env:"WEBDAV_HLS_CACHE_BACKEND" desc:"Cache backend: none, memory, file or s3." introductionVersion:"8.1.0"`
	CacheDir     string `yaml:"cache_dir" env:"WEBDAV_HLS_CACHE_DIR" desc:"Directory for the file cache. Not the thumbnail cache directory: segments are gigabytes." introductionVersion:"8.1.0"`

	CacheS3Bucket    string `yaml:"cache_s3_bucket" env:"WEBDAV_HLS_CACHE_S3_BUCKET" desc:"S3 bucket for the HLS cache." introductionVersion:"8.1.0"`
	CacheS3Region    string `yaml:"cache_s3_region" env:"WEBDAV_HLS_CACHE_S3_REGION" desc:"S3 region for the HLS cache." introductionVersion:"8.1.0"`
	CacheS3Endpoint  string `yaml:"cache_s3_endpoint" env:"WEBDAV_HLS_CACHE_S3_ENDPOINT" desc:"S3 endpoint for the HLS cache." introductionVersion:"8.1.0"`
	CacheS3AccessKey string `yaml:"cache_s3_access_key" env:"WEBDAV_HLS_CACHE_S3_ACCESS_KEY" desc:"S3 access key for the HLS cache." introductionVersion:"8.1.0"`
	CacheS3SecretKey string `yaml:"cache_s3_secret_key" env:"WEBDAV_HLS_CACHE_S3_SECRET_KEY" desc:"S3 secret key for the HLS cache." introductionVersion:"8.1.0"`
}
