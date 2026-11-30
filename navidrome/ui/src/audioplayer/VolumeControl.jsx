import React, { useCallback, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { IconButton, Slider } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import VolumeOffIcon from '@material-ui/icons/VolumeOff'
import VolumeUpIcon from '@material-ui/icons/VolumeUp'
import { useTranslate } from 'react-admin'
import { useDispatch } from 'react-redux'
import { setVolume as setPlayerVolume } from '../actions'

const useStyles = makeStyles((theme) => ({
  root: {
    position: 'relative',
    width: 48,
    display: 'flex',
    justifyContent: 'center',
    color: theme.palette.text.secondary,
    '&:hover $sliderContainer': {
      opacity: 1,
      visibility: 'visible',
      pointerEvents: 'auto',
      transform: 'translate(-50%, 0)',
    },
  },
  sliderContainer: {
    position: 'absolute',
    bottom: '100%',
    left: '50%',
    height: 140,
    display: 'flex',
    justifyContent: 'center',
    boxSizing: 'border-box',
    padding: theme.spacing(1.5, 1),
    borderRadius: 12,
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.shadows[4],
    opacity: 0,
    visibility: 'hidden',
    pointerEvents: 'none',
    transform: 'translate(-50%, 4px)',
    transition: 'opacity 150ms ease, transform 150ms ease, visibility 150ms',
  },
  slider: {
    height: '100%',
    color: theme.palette.primary.main,
  },
}))

const VOLUME_STEP = 0.05

export const VolumeControl = ({ audioInstance, volume = 1 }) => {
  const classes = useStyles()
  const translate = useTranslate()
  const dispatch = useDispatch()
  const rootRef = useRef(null)
  const volumeRef = useRef(volume)
  const previousVolumeRef = useRef(volume || 1)
  volumeRef.current = volume
  const label = translate('player.volumeText')

  const setVolume = useCallback(
    (nextVolume) => {
      if (nextVolume > 0) {
        previousVolumeRef.current = nextVolume
      }
      dispatch(setPlayerVolume(nextVolume))
      if (audioInstance) {
        audioInstance.volume = nextVolume * nextVolume
      }
    },
    [audioInstance, dispatch],
  )

  useEffect(() => {
    const element = rootRef.current
    if (!element) {
      return undefined
    }

    const handleWheel = (event) => {
      if (event.deltaY === 0) {
        return
      }
      event.preventDefault()
      const direction = event.deltaY < 0 ? 1 : -1
      const nextVolume = Math.min(
        1,
        Math.max(
          0,
          Math.round((volumeRef.current + direction * VOLUME_STEP) * 100) / 100,
        ),
      )
      volumeRef.current = nextVolume
      setVolume(nextVolume)
    }

    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [setVolume])

  return (
    <div ref={rootRef} className={classes.root}>
      <IconButton
        aria-label={label}
        onClick={() => setVolume(volume === 0 ? previousVolumeRef.current : 0)}
      >
        {volume === 0 ? <VolumeOffIcon /> : <VolumeUpIcon />}
      </IconButton>
      <div className={classes.sliderContainer}>
        <Slider
          className={classes.slider}
          aria-label={label}
          orientation="vertical"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(event, value) => setVolume(value / 100)}
        />
      </div>
    </div>
  )
}

VolumeControl.propTypes = {
  audioInstance: PropTypes.object,
  volume: PropTypes.number,
}
