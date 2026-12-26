-- CloudCore Wetter/Zeit im Spiel anwenden (vom Panel gesetzt, Realtime).
local current = nil

local function applyWorld(world)
  current = world
  if type(world) ~= 'table' then
    -- Zurueck auf GTA-Standard: Uhr laeuft wieder normal
    NetworkClearClockTimeOverride()
    PauseClock(false)
    SetWeatherTypeNowPersist('EXTRASUNNY')
    return
  end
  if type(world.weather) == 'string' then
    SetWeatherTypeNowPersist(world.weather)
  end
  NetworkOverrideClockTime(tonumber(world.hour) or 12, tonumber(world.minute) or 0, 0)
  PauseClock(world.freezeTime == true)
end

RegisterNetEvent('cloudcore:world', function(world)
  applyWorld(world)
end)

CreateThread(function()
  Wait(2000)
  TriggerServerEvent('cloudcore:reqWorld')
  -- Wetter/Zeit regelmaessig nachsetzen, falls GTA es zuruecksetzt
  while true do
    Wait(10000)
    if current then applyWorld(current) end
  end
end)
