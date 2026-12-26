-- CloudCore Wetter/Zeit: Panel schreibt .runtime/cloudcore-world.json,
-- hier alle 2 Sekunden geprueft und an alle Spieler geschickt (Realtime).
if not TX_SERVER_MODE then return end

local lastRaw = nil
local current = nil

local function loadWorld()
  local raw = LoadResourceFile('monitor', '.runtime/cloudcore-world.json')
  if type(raw) ~= 'string' then
    if current ~= nil then
      current = nil
      lastRaw = nil
      TriggerClientEvent('cloudcore:world', -1, nil)
    end
    return
  end
  if raw == lastRaw then return end
  local data = json.decode(raw)
  if type(data) ~= 'table' or type(data.weather) ~= 'string' then return end
  lastRaw = raw
  current = data
  TriggerClientEvent('cloudcore:world', -1, current)
  -- Bestaetigung fuer das Panel (echte Uebernahme, Spielerzahl)
  local players = GetPlayers()
  SaveResourceFile('monitor', '.runtime/cloudcore-world-ack.json', json.encode({
    seq = data.seq,
    weather = data.weather,
    hour = data.hour,
    minute = data.minute,
    freezeTime = data.freezeTime == true,
    players = #players,
    appliedAt = os.date('!%Y-%m-%dT%H:%M:%SZ'),
  }), -1)
  txPrint(('CloudCore Wetter/Zeit uebernommen: %s %02d:%02d'):format(
    data.weather, tonumber(data.hour) or 0, tonumber(data.minute) or 0))
end

RegisterNetEvent('cloudcore:reqWorld', function()
  TriggerClientEvent('cloudcore:world', source, current)
end)

CreateThread(function()
  Wait(1000)
  while true do
    loadWorld()
    Wait(2000)
  end
end)
