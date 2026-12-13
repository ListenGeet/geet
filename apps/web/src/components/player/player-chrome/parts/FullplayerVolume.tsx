/* eslint-disable */
// @ts-nocheck
                  <div className="fullplayer-volume">
                    <button
                      className="btn-icon"
                      aria-label={player.muted ? 'Unmute' : 'Mute'}
                      onClick={() => player.setVolume(player.muted ? 1 : 0)}
                    >
                      <Icon icon={player.muted ? SpeakerX : SpeakerHigh} />
                    </button>
                    <input
                      aria-label="Volume"
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={player.volume}
                      onChange={(event) => player.setVolume(Number(event.target.value))}
                    />
                    <span>{Math.round(player.volume * 100)}%</span>
                    {me?.showLyrics !== false ? (
                      <button
                        className="btn-icon"
                        aria-label="Lyrics"
                        onClick={() => void player.showLyrics()}
                      >
                        <Icon icon={MicrophoneStage} />
                      </button>
                    ) : null}
                  </div>
