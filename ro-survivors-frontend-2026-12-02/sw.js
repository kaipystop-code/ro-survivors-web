// generado por game/pwa-plugin.ts: no editar a mano
// SHELL, ASSETS, RELEASE y PRECACHE se rellenan al servir o publicar el juego (scripts/precache.py): no guardes aquí sus valores
const SHELL = 'ro-shell-c8983e9e9208';
const ASSETS = 'ro-assets-d263394876dc';
const FONTS = 'ro-fonts';
// versión de release.json: la página solo avisa al jugador cuando cambia
const RELEASE = "2.0.0";
// Optional accelerator: version with the shell but fetch only for a battle.
// A missing WASM binary must never block installation of the JS game.
const COLLISION = 'build/collision.wasm';
const FILES = JSON.parse(atob('W1siYXBwLWljb25zL2FwcC1yby0xOTIucG5nIiwzMDk5NCwiOWFmMjZjMjlhYTZmNmU1NGM0MjRkNDBjZTRlMTExYWU0MDI4MzBiNTA5NTY5ZWVhYmFiMGRlNmUzMjllNWRlNSJdLFsiYXBwLWljb25zL2FwcC1yby01MTIucG5nIiwxMzc2NTQsIjA1ZGM4ZTUyMjA5M2E5N2VmZjIwNjdmODE3MDM0MWQwNjQwNjM3OWQxZTlhOWU2MWZlY2Y0YTZmNTJmZTk5MzUiXSxbImFwcC1pY29ucy9hcHAtcm8tYXBwbGUtMTgwLnBuZyIsMjQ1OTEsImI0OTc4OThhNGU0NWIyNTQ1YjhkN2IyODdkYWQ4MDhkMjY3YzgxMjZiODdmNjExMjNhZjBkYjA3YTdiM2ZjYjgiXSxbImFwcC1pY29ucy9hcHAtcm8tbWFza2FibGUtNTEyLnBuZyIsMTA4MDc3LCI1MjU5NGM3MzcxM2FhMmRlMmQ2ZWExZDJmYmMxNzcyNjM4ZTk4NTQ4YTZkN2NkMWEyMDQ1YzVhYTgwNTZlZTdiIl0sWyJhcHAtaWNvbnMvZmF2aWNvbi1yby02NC5wbmciLDUwMDksImVlNzQwNTVkMTI3Y2MzYzRkYTliMGRhMTRjNGI0ZTRiOGRlM2VhMGE2YWY1Y2RjOGRlMDUxN2U1MTlkZWE3ZmEiXSxbImFwcC1tYW5pZmVzdC5qc29uIiw2NjUsIjQwMmI0ZTdlNzMwYTliYmY2YWI5Y2Y1MTYwYjRjYmMwZDUyOWJhMTNmNWQyOWVjMjMzZjBmMmFhNzFlNGQ0NjMiXSxbImF1dG9wbGF5LmpzIiwxODI5NTEsIjg3ZjE3OTYyZTc5MTc3MWU5ZDdmNTRhMzZlYzJlY2I2ZjlkZjY5YTFmZGE2YjI2MWNiMjNjNzY2N2E4MmNkMWEiXSxbImJ1aWxkL0JpdG1hcEZvbnQtQjJNSXE1Nk4uanMiLDEzMzY0LCIzYjQxMTcwNzA0Y2JlYTY5NWQxMjJmZWJkMDZjNTY3MzExMGYxMjcyODk3OGI2Mjg1Nzc0MDE3ZmY2NWNhYTZhIl0sWyJidWlsZC9DYW52YXNQb29sLWJMcURXYlVxLmpzIiw3ODYyLCIxZTgyNmY5YWE4ZGNjMGZhYzU5YzBmZjVjNTYyMjhhZWE3MTA2Y2NhZDA3NjQ1NmY2MGFkZWQ5ODZkZmEzNWMxIl0sWyJidWlsZC9DYW52YXNSZW5kZXJlci1DVnRIbWk2WS5qcyIsMTg4MjcsImU1Y2E3NWUzOGYxYjNhMjhmZTE1MTQ0Njg0OTQyMGZmMjQ1NWRkZjBjMjZjNGNmMTY1ZTBkMjQwYjZmYjg1MmUiXSxbImJ1aWxkL0ZpbHRlci1DZGdIWVUwei5qcyIsMTEzMSwiMWRlMDU2MzNlYzYwMjMzY2ExM2ZkYWQwOTQxYjQ4NmYwNmIwMmMzNjYxNDQwYmM4NjZlYmE3OGQ0YTM3NTQwZiJdLFsiYnVpbGQvUmVuZGVyVGFyZ2V0U3lzdGVtLURGdmhwNWR0LmpzIiw1NDIyNCwiNTRlZjFkZWUxZjBkZGZlYjQyMmZkMmIzMjY5MTU4YjVmNzVjNDA0NzBiZDRkYjhjYjhlMjNlYjJjOTNmNjA3MSJdLFsiYnVpbGQvVGV4dFN0eWxlLUNLOU1LN3ZPLmpzIiwyMjE1MiwiZWI4MzcyOTA5YTkwNTk5MzU4OTdkYjEyNDFjYjM2ZTlmMzhkMDg4MmI0ODA0NzQyNTJkMzI3NTNmYjQ2MWM4MCJdLFsiYnVpbGQvV2ViR0xSZW5kZXJlci1EamFaVlBqTS5qcyIsNzQxODksIjIzNWZiMjdjMzY4ZDdlNmEzMGFmYTA2NzVjMDA3ZGIwZDIyOWJkYmUyZGI1MzNjY2UxMjA3YzEzZmNhN2YzMmYiXSxbImJ1aWxkL1dlYkdQVVJlbmRlcmVyLURrd3drVl9TLmpzIiw1Njc3NiwiMjRjYWEzMWY1ODBjYWJmNGUzYzRiMDE3ZmU0NmFiMWQyYTRmZGU3Y2MwOTRiN2Q2MzUxZDA5YTAyNjZmYjY1MSJdLFsiYnVpbGQvYnJvd3NlckFsbC0xUVFzaUF6Ry5qcyIsNDQ0NTUsIjA2Y2JkYjQ3YWMzMjQyMzkwMjVjYzRlNDZlNmRmNTYyMTIwMTU5ZTc4ZjljYjljYTkzYmFmMzI3NTZmZTExYzAiXSxbImJ1aWxkL2NvbGxpc2lvbi53YXNtIiwyOTg2LCIxN2ExNjk5OTVlYWU5MmY5ZTAwYTc0OTMyZmQ5MDRhNzQ3Njk4M2NkMjZjYWIyYmIxNjM3YWJkMzdiZDViNjNkIl0sWyJidWlsZC9nZXRQbzJUZXh0dXJlRnJvbVNvdXJjZS1CaUh3MDViay5qcyIsNzAwLCJjODQ1MGJmMjlmMTdmMDY3NjBiYzE4YmIwMzNhNTA2MmE3YzQwN2U4MTg2NWQzZGNmYzMyMjkyODUxMWFkMzMxIl0sWyJidWlsZC9nZXRUZXhlbFJhbmdlUmVjdHMtRDY0RmZUZVQuanMiLDEwNTYyLCJlN2Y3OGE0M2U3MjNlZGYzMWUxODdiNGU0N2Y3OTc1NWRmODIxNjg5NzU0ZTkyN2ViNTJiOGE1OTYyZjAxY2JhIl0sWyJidWlsZC9tYWluLUI1ZlBaSDFNLmpzIiwyMDMxOTUxLCI3ZGMxZWFmYzIxZDExZGZhZDI2MzA5ZjUzMDJjZmY3MDcxZjViNzlmZTI2MWFkMGQzZTc0MjE1ZjYxMzVjZjQ3Il0sWyJidWlsZC9tYWluLWhPY082cHp1LmNzcyIsMjU0NTgxLCJhMDM5OTQ2MzhlZTQwNmFmOTcyYmM1MGIzNTdhOWE3ZTgwNWJhNzM1MWU2NmEyZmQ4MDE5ZjY5MjFkMjIxNmU1Il0sWyJidWlsZC9zb3VsX2xpbmtlci1KSTdfWnpGdy5qcyIsMzMxNDk2NSwiZWNjNjljMWNmMTYyNGRlZWVkNTE2NDFkNzBkZjU0NGJiMTNmMGU3NDZiNTg4YzVmZWJiYjJmYmE1OTFhNGQ0YSJdLFsiYnVpbGQvdGFsZW50cy1DM3FnZWEwMy5qcyIsOTYxNiwiODllODg1OTVjMjVlZmEzNzY3ZjYxNzcwNzRhYTg0ZTIyN2UzMTJmOWZkNWY5NWUzOGZhZGIzMDI5MjYyMTRkYiJdLFsiYnVpbGQvd2Vid29ya2VyQWxsLUNLT1BOTm5WLmpzIiwxNTUwMiwiZGQwOGU1ZGZmMTJiYTU3NThhOGE0NWUxYzM3MTRjMzMwMGJkZDdiNWQyMTZhMzA0ZTM2ZDM3Y2IzY2MyOWFmZiJdLFsiZXh0ZW5zaW9ucy9idWlsdGlucy5qcyIsMTUwMCwiZmQwMjEwMjBhZDg0Y2IwNDgzMWJmMjFhZGIyNTZmZTdlZjU1ZmQyNTE3YTFhODM4ZWMxOGFkNmNhZmFkN2M3MyJdLFsiZXh0ZW5zaW9ucy9leGFtcGxlcy9maWVsZC1zdHVkeS5qcyIsMTA2NSwiYzU0OTI4NTJjMzI3Yjg4MmNhZjYzN2RiMzliZDhhYzkxZTZjZDFmNmYyYjY0MmNlN2M1MDQ1Mzk1ZTFjOTIwNyJdLFsiZXh0ZW5zaW9ucy9nZWFyLmpzIiw3ODEsIjFkZGNhYjkwZTNmZWI1OTU2MzQwNGFkNDFmNzlmYmFmZGRkNDcxMjdmMWU5Y2FhM2Q3MDhmYTU2MWQ3MmMyMjEiXSxbImV4dGVuc2lvbnMvaW5kZXguanMiLDY1NCwiYTU1ZWExNGE1NTBhOTY0YzQ1N2Y2ZTBkZGEyZTJkMWJkNmNkYmNlYjI3NzJmMWYzYWY4YTNlMzE4ZjhhYzMwYiJdLFsiZXh0ZW5zaW9ucy9sb2NhbC5qcyIsMTgzLCJmZmM3MGI0MjkyYWU0ODlmNjU4NTE4MjlkYzBjNTY2YmQ5NmI1Yjc4MTNlYTQyYWIwMGVjZDBiMThjM2M3MmMzIl0sWyJleHRlbnNpb25zL3JlZ2lzdHJ5LmpzIiw2ODUwLCIyYjUxNDhmYTY1ZWVmODcwZjRhYWZkYzM5NjFmZjVhOTNjN2IxZjJmMDI3NjYzOGI2MTcwZWNmZGRlMjc4N2IyIl0sWyJpbmRleC5odG1sIiw2MDQyMywiMmZmM2ZlY2FmMWIyOTVjMjk0Nzg2MjQ3NWQwNTk5Mzk1MmIwN2JiM2IzNTU2NWE5ZThkMDg3MTllYmQxMTEyMSJdLFsicmVsZWFzZS5qc29uIiwxMzYwNiwiZDY2MWRhZTNmZTVmN2JmYWNhMjlmMThjZDI0YjM5MDk3OTkxYzYxMDhmMjViNzhiNWRmNzEyODg3OGMzNjU1NSJdLFsic2F2ZS1jb2RlLXVpLmpzIiw3MTcxLCI3MWM3Yzc3YmUxODkzZjI1YTA1NmU3NWFkYjFmZGI0NzY3OTdlNjkzNjEyMDJhOGVlMDE2MGRiN2FmMzQ3Mzk5Il0sWyJzYXZlLWNvZGUuanMiLDU0MzQsIjg0YjA0ODQyMThiMTJhMDFkMmFjOWYzOWVmNTA1Y2NiNGYwNDE5N2E5ZGQ2ZmJmNDlmZWM5ODI2NTE5YWY5MDgiXSxbInNhdmUtaGlzdG9yeS5qcyIsMTgzNSwiN2JlNmMxODQwMjZjYjZkY2Y0NTAzOGNjMjA3NDBiOTRhZDBkZDNkNzAxMjdjMjYyYjI1NTY5ZTI1YWNkOWFjNyJdLFsic2F2ZS10cmFuc2Zlci5jc3MiLDM4NzQsIjYzNDM0N2Q5ZjZiMDRjOTQ5YjI5MWQwY2U1Y2U1ZWZjODI2YzczZWI5MTY4YjlmZDRlOWM1MTZlMmNmODc5MWUiXSxbInNhdmUtdHJhbnNmZXIuanMiLDI2Mjg3LCI2MDIxYmI5MTVkZDY4Zjk1YTg2ZDBkNDJkNzQ2MDNlMDZkMDA5NjBjN2NmNjAyYzlkZjUxM2Y3YjIwY2ZhYTJmIl0sWyJzdGFuZGFsb25lLWFkdmFuY2VkLW91dGZpdHMuanMiLDU3OSwiYmZhNzYzMzU2ZjAxNTA3ODU3ZjhiNzE2NzkxOGI1YTNhOTM3NDU2OGI4NzRmZjFhY2YxYTJlZjU1ZTY3ZWQ2YSJdLFsic3RhbmRhbG9uZS1hZHZhbmNlZC1wcm9ncmVzc2lvbi5qcyIsNTU1LCIwY2I0MjcyZmRkNGUyODczY2UzYmFiODJhMThhZTI0NWM2MGRmOTg2OTdkNDEwZTdjZjMwOTMwZTAwNTAyYTEyIl0sWyJzdGFuZGFsb25lLWFkdmFuY2VkLXNraWxsLW5hbWVzLmpzIiwyODQ2LCJiMzM1ZjI0YTVmYzg5ZTAzZTU0YzcyYWQyYzcxZjcxNzUxYmQwMTFlNzU4M2NmZTQ5NDBiMzZkNjc5Mjk1M2FmIl0sWyJzdGFuZGFsb25lLWFkdmFuY2VkLXNraWxscy5qcyIsNTU1NzcsIjZjZjJlNjM0NTM3YjJkOWUwMzcxYTI4NjAyZTQwN2E3NTJlZWY3NWQ3NmU2MWYyMjhhNjRmY2VhMWVmODJjZTEiXSxbInN0YW5kYWxvbmUtYW50LWhlbGwuanMiLDExNDE0LCIyOGVlYWY2YWE0Y2M3YTVkMDhmZGExNzRlYzgwYTAxNjllZGUzNWU2M2I4NGM0MzBhYmJjNjE2ZTQzMjhjMjk0Il0sWyJzdGFuZGFsb25lLWFzc2V0LXRpbWVvdXQuanMiLDEyODUsIjBlNDU0OWJlNDkzZGY3MzQ5MThhMzczYzNiNzYwMWJiMTU1MGZhYzg4YzFjZWFjYjk4NTYxYzE1ZTU2NzNhODQiXSxbInN0YW5kYWxvbmUtYXVkaW8uanMiLDc3NTEsImM3NjNkNDE2MDY1ZDIzNzIzZWNiY2NhYzQxYjEzOTNlZDkwNGE3N2E5ZTU1OTc4NDdkZmYzZGE5MGU2ZDBjMDAiXSxbInN0YW5kYWxvbmUtYXdha2VuaW5nLmpzIiwyMDA0LCI2ZjRlOTA3ZmM2OWZjYjhjYmU2ODBhY2RkMzlkMzhmNGEyNWU2MmMwZmY0OTQ0MDZjY2U1NjhlZDBjZTkzNTRmIl0sWyJzdGFuZGFsb25lLWJhdHRsZS1jb250cm9scy5qcyIsMTMzOTksIjE5ZjZhMGQ5OGM3MmY0MGQ5ZmU2ZmIxNjFhMGY4OTllYTRkYWZmYjAwMDNlN2UzZmZjYmI1MmRjNmJlZWEzYjEiXSxbInN0YW5kYWxvbmUtYmlvbGFiLWF1cmEuanMiLDMxOTQsImI3NzYyMTliYWU5MTRjMGNmYWU4YTUyN2M0MGVmYWZiY2JkMjk4ZjFhNjEzNDgyZWRlYTdmMmI1NjM3ZTFkNjEiXSxbInN0YW5kYWxvbmUtYmlvbGFiLXN0b3J5LmpzIiwxNTM2MCwiOWEwODk1OGZmMzUzNmRhNDkyYzg3NjdhZGZjYjc0YmMyYzY4YWU1OTYzMDRkZDM0MGUyMWY4NDNiMDE4NWFlYyJdLFsic3RhbmRhbG9uZS1iaW9sYWIuanMiLDEyNTM2LCIwMWE4YTljNTY1ZDE3MDVlMzFhZmQ1ZDg2NWI3MzI4NWUwMTE0MjJmZWMwNWM2NjE5OTM4ZjI4MWUwMjAxZDdmIl0sWyJzdGFuZGFsb25lLWJvc3MtZnVyeS5qcyIsNDY1OSwiMDU4ZTJjMDM1NjY0ZDg3YmJmZWMwZTJjYzdmOTZhNjA5NDE5ZjJlNDAzMTU5NGRkYzQ4YTIzZDMxMDFhOTAxYSJdLFsic3RhbmRhbG9uZS1ib3NzLXN1bW1vbnMuanMiLDE2NDAsIjAwYTgwYWZkN2U3NmEyZWNmY2Q1OTM2MzQ5YmVlYzA3Y2VjYTI1NGIzMjgwYTY0M2IxYzMyODVhY2ExNzBkMjQiXSxbInN0YW5kYWxvbmUtY2FyZC10cmlnZ2Vycy5qcyIsNTk5LCIzNjI3NTE2NmZjYWYzMDMxOWIxMWVjYzExNmZiOWVlN2Q3Y2JiNDZjMDk5MTkyOTg1YTNhOTRmMWY5NjdmNWEzIl0sWyJzdGFuZGFsb25lLWNoYXJhY3Rlci1wcmV2aWV3cy5qcyIsNDc3MywiN2MxYTBkMWY2Y2ZiMzc2NjgwZDA4YWE1MDliZjQ2NzlmMjNmYjhmYmM4Nzc5ZGVjZTJjYWNlMGIwZjA2YzYwNyJdLFsic3RhbmRhbG9uZS1jaGF0LWtleWJvYXJkLmpzIiwyMzU3LCIyZjQ1N2FmODUzMzFmMDMzYzM3OTFlM2M3OTFiMjMxZTFjMzU3MzA1Y2U4NjkwZGI1NzJkNGU5MWMyZmZlMmU2Il0sWyJzdGFuZGFsb25lLWNsb2NrLXRvd2VyLWNhcmRzLmpzIiw3MjA1LCI5MTIwYjYwNjdiMzk4NDIzY2UzZjdkZWNjOWU1ZmQ4NWI4MWJmYzc5NTA2NDliNWI2MWFhMTI1MDllNzcwMmNjIl0sWyJzdGFuZGFsb25lLWNsb2NrLXRvd2VyLmpzIiw1MzM2LCIxYWM0ODFmMWI4YjliN2Y4NjY4NTY1MjE4OWUyNDc2ZGIyMDhmZjM0NGZiODJhNjFjMGI1NmU0ZDgxM2Y4ZDkwIl0sWyJzdGFuZGFsb25lLWNvbGxpc2lvbi5qcyIsNzk4MywiYjRjYjE3YTRhMmY0NzZlM2Q3OGM5YzVjMDg2NjBjOTUwYWY5ZGM3MTYzZjRkN2U4ZjAxYTA5MjI4NDZmOGJhYyJdLFsic3RhbmRhbG9uZS1jb250ZW50LmNzcyIsMTg1MjQsIjVkZDljODgyNDMwYWQxNDQ5YzY5YTA3MDI4Yzg1Njk1ZmY3YTBiYTA0NWNkZjkzZDdmYTkxNTZhNWQ4N2U4YjMiXSxbInN0YW5kYWxvbmUtY29udGVudC5qcyIsMTc4MzIsIjBkZTgzMThjYzAxMDRkODdiN2YyMmM2YTViY2I4YWUxNTBmZDZjNGUzYjZkMGM5MmY0YzQ5MzVmNWU4YWRmMjUiXSxbInN0YW5kYWxvbmUtZHVlbC1wcm90b2NvbC5qcyIsMTE3MSwiZjhhOWU0NDhkN2I0OTk3OGMzMTBlZmVhYzMzZTE2MTE4MTMyMTQ1N2FiNTg4NzRhYTA5YTQ1YjRlOGFkNzJlZiJdLFsic3RhbmRhbG9uZS1kdWVsLmpzIiwxMzc5NiwiMjViZmVhYWJlNjIzYTgzNzBiMDE3OTcxMWEwNzFmNjkyNjE5NzE2YTQwOGQ4ZGM2YzVjOWJhOTg1NDQxNWZlMCJdLFsic3RhbmRhbG9uZS1lbnRyeS1tZWRpYS5qcyIsODIwNiwiMDkyODZmZTFkNzJjYTBhZGVhNWQ3NTFiN2JlM2JkZmUxOTg3YzdjZjg1MTJiNGY0ZWFlZjExOWEzZWU1MjE5OSJdLFsic3RhbmRhbG9uZS1mYWxjb24uanMiLDY4MTAsIjMzNzQxNTYwZGZkODdmM2EyODJhZDNhNDFjMWJjZjg3ZGY1ZDJiM2FiZjliMmU0ODk1NGMyNjg2MDdmNDE1NDciXSxbInN0YW5kYWxvbmUtZ2Vhci1zY29yZS5qcyIsNTYxMywiZjQwZjQ5YTExNjRiYWIzMmM2ODVhOTJiZjIzODE0ZmRiMzgwMzcwMjQzMGY0NGU5NDE0M2QzMzNmY2I2ZmY5OSJdLFsic3RhbmRhbG9uZS1nZWZmZW4tZHVuZ2Vvbi5qcyIsNjI5OCwiZGM4ODVlMWU3M2ExM2UyODE3MmIxMWEwMzJlNTJjMWUwYTRmMGFkNmJjNWMwNDZlZTA1MjU3MjkxZTFjZmQ2ZCJdLFsic3RhbmRhbG9uZS1nbGFzdC1oZWltLXN0b3J5LmpzIiwyMTU3MCwiYTZhZTYxM2RhODkwZjM5ZWNjMmIwYTQ2YjUzNWNkZTY3MGVlYjZjZDZlMTQwYjdmZDBlYTRmZDYzMTFjYjM3YSJdLFsic3RhbmRhbG9uZS1nbGFzdC1oZWltLmpzIiwyMDY1LCI0ZjlmYzc2ZjE1NmFlMWZkYzhkNThmOTI4MjBiMzAxMTcwY2NlMDk4ZDI0NmQ2MWMwNzNjNDEzMDNiZDMwYmJlIl0sWyJzdGFuZGFsb25lLWl0ZW0tcGFnZXMuanMiLDIxNzMsIjMxYjU0ODU4MDZjZjI4NzNhNjYyMThkYjVjOTVkYzU4YzA0M2MwMGI2YzgyYTdiMTUxMjc0NDc3M2UxZjBiZWUiXSxbInN0YW5kYWxvbmUtamV3ZWxlci5qcyIsNTg5MCwiZDk4OGE2OTgwNDllYWJkZTc0MTdhNGQ3M2ZmODA2OGZlZmEyZjQ4M2VmZWJmZGU5MTZkMWNkZjU1ZDc2YjVjZCJdLFsic3RhbmRhbG9uZS1sYWJ5cmludGguanMiLDI5NDcsImU1ZmFkMmVjMTlmNGJhOTRhNmVjYjUxZjIxNDEzNjdhMDIxYjY1OTdmNGQwYzM5NmVmNjQ2NmZlZTA0MGM1OTYiXSxbInN0YW5kYWxvbmUtbWFwLWFzc2V0cy5qcyIsNjM2NSwiOTI3YmZmZTVlZmE5NjRmNGMyZGFhZTYyMWEyODQxNzM2NDliMzYzZWVhMzhiN2M0MDc3MjQyMWFiMDViOWQwOSJdLFsic3RhbmRhbG9uZS1taXJyb3ItaW1hZ2UuanMiLDg1MDcsIjFjZWZjNjc1OTJlOTY2ZmMzZGMxN2NkMjRjNWVhNmVjYTlmMWUzZDQyMDUwOTNkYmFiNjRlMTE5ZjFlNzZkMGYiXSxbInN0YW5kYWxvbmUtbmV3cy5qcyIsNDM0OCwiNTM0NTJiNDBjZDkyNGQzZTMxNzU4YzM0ZGFiZmNlOTdlYjVkYTY5MDgyY2U1OWE5NmFmMDFiYWY5M2EyYzE5ZCJdLFsic3RhbmRhbG9uZS1vcmMtdmlsbGFnZS5qcyIsMjUyNSwiMDYzMDAwYjhiNzJiMzZjMzU0MDRiZWJlMzNjMjBlMDUzMGRkNTA0NTVlOTlhOWQyM2ZmOGFlYjA3M2YzM2NhNiJdLFsic3RhbmRhbG9uZS1wYXJhZGUuanMiLDI1MTQsIjMyNzAwNmM0NmE3Y2FiMjYxMjBiZTg2OTczZjc2ODVhZDlmMjQxMDMxMzQ4ZWI4Y2YxMzY2MTRlYjI2N2UwZjUiXSxbInN0YW5kYWxvbmUtcGFydHktY2hhdC5qcyIsMTAxMTUsImVlOGI1MmRlODIzNTJlNWEwNmYxMGFhMDYxNWE1Njk0NTg3M2QxYWNkM2I4NDQyMTg0ZWMxN2EyMzU5M2U5MTkiXSxbInN0YW5kYWxvbmUtcGFydHktY2xpZW50LmpzIiwyMTQ5MCwiNDNjYTc0ODgyZTlkZjM0NDc3N2I0NTgxNTY3ZDc2NDNlNGM5MjZiMjdiYjljZjY2NGUyYmZhZmU0ZmFkYjI4NCJdLFsic3RhbmRhbG9uZS1wYXJ0eS1jb21iYXQuanMiLDQ2NTIsIjU4NWJiOGQxZWQ0MzU3NjgyNTUzYTRkYTQ0NTM5NmU3OWEwNjRkOWNmZjhiOWYyNjU0NDc4ZGZlZTMxMzlmNjQiXSxbInN0YW5kYWxvbmUtcGFydHktY29uZmlnLmpzb24iLDcyXSxbInN0YW5kYWxvbmUtcGFydHktaGVhbGluZy5qcyIsMzU4MiwiNGExNGVhYzM2YWE4MzUxNGQ3N2U5ZmY5MTdjNTc3NDA4Zjc5NmU1YjM5NTc5MWNiNzIxNzc5M2Q1YmU2ODJjMiJdLFsic3RhbmRhbG9uZS1wYXJ0eS1pbnZpdGUuanMiLDE3NzQsImMwMTFkNTgwYzc3MWRmMjI1MmU2Y2VmODlmNDRlZDk1NWJiYWEyYTlhZjY4NTZiZTE3NDA4MDJhYWM3OTZjNWYiXSxbInN0YW5kYWxvbmUtcGFydHktbG9vdC1mZWVkLmpzIiwxNTM0LCI5YzAwNTRjOTIxZGU3MTAwZTc4NmI5OTg5YTFjYmEwYWJhMmYzYjRjNmRhNjNiYTM1YTNjNjRmNDFhMTRhOTFjIl0sWyJzdGFuZGFsb25lLXBhcnR5LXBpY2tlci10YXBzLmpzIiwyMjI4LCIwMDVjN2RjMTk3NTYxZjVkNGU0NTJjNzMyN2M3Y2JmYWFiODIxMTk5NmM3MmE3MGM1ZDZhZTAxYjc2YmViYTNjIl0sWyJzdGFuZGFsb25lLXBhcnR5LXByb3RvY29sLmpzIiwxMTY2MSwiNGJlNWQ2YTQzYTA0ZjIxYWIyODdkMTcyM2M2M2Q1NzFkYWFkZDAyNTc1MmQzYmFkOWQ4MjU4ZjZkNTIwNjk0ZiJdLFsic3RhbmRhbG9uZS1wYXJ0eS11aS5qcyIsMzYwOTEsIjZmODZhOGMwOGZkZTJkNDRhN2Y1ZWNmYmMxZjNkNmQ3NTUyMjViM2ZlYjJkMWY3Y2IxZTNkN2ViNmUyNzliZDQiXSxbInN0YW5kYWxvbmUtcGFydHktd2luZG93LmpzIiwxMDc2OSwiNDBmMjg4YjllY2E5ZjVhYjIxOGY0NWUwYjRiNjViNGZhNmFkNmQ2YmM3NjhhZmQ4YzIwNWNkODFhM2MyN2MwNiJdLFsic3RhbmRhbG9uZS1wYXJ0eS5jc3MiLDQwNDAzLCI2ZWNhNzQ5OGFlMWZlNjM2OWIwYzA4YjkyNmMxZDEyNzg2NmYxZmVhMGM4ZDhkZWQ1N2ViNzdjNDAyNTEzYjRmIl0sWyJzdGFuZGFsb25lLXByZXNldHMuanMiLDM1MjUsImRhM2Y0YTRhNTRhNjdmZTY0MGM2OWRiNDdmMWUxNWM1MTM3NWFmM2Y3YjUxYmI1MzBjYjBiMDVkMjExN2FiNzUiXSxbInN0YW5kYWxvbmUtcHZwLWJhbGFuY2UuanMiLDIyMDYsIjlhOGViNDg1MTFiYmI4NzA0ZWY4ZDVjZDQ2Y2U2ODYyNTRiOTdlOWQ2OTk2NDg3ODY1YjhlMTQ2Y2ZiNzdkYmIiXSxbInN0YW5kYWxvbmUtcHZwLWJ1aWxkLWFjY2Vzcy5qcyIsMTkwNCwiNTk4ZWZjMzM4MWRhZGYxNTIwNGI5OGU0M2UwNTAyNWJmMmM0Yjc2YjNjZDMxYjE1YjJjNDFlNDViYzU3NGU3ZCJdLFsic3RhbmRhbG9uZS1wdnAtYnVpbGQtdWkuanMiLDEwOTA0LCI3NWJiZDU3MjBjZDQ4YWQ4ZDRhZDE2NTc5ZWIyMjc0ODEwYmZmY2JlZWQ4MjhiNzEzMmQ3N2M1N2MwYTk4NmE0Il0sWyJzdGFuZGFsb25lLXB2cC1idWlsZHMuanMiLDQwOTQsIjI0NGU1OTk3MDE2ZThiZWIxZjRlZTExNDIyYWQxNmQwOTIyOTc2YTA0MzRkMWM0OTFmNDIyNzQxODIwMjUyYmEiXSxbInN0YW5kYWxvbmUtcHZwLWNoYXJhY3Rlci5qcyIsMTY5MiwiMDJjYmQ3ZmZmY2FkMWIyNmM3NjQzNGIyMjc3Yzg0NjBiODllYTI5ZjM3NDE3YWIzNzRhZjVmNzhkMTA1MDM3MSJdLFsic3RhbmRhbG9uZS1wdnAtY2hlc3RzLmpzIiwyMTExLCIzZmRiMWU5Y2ExMDJkNGFiYzkzZDIyMTdhODhhNjhlZGRhOWM0OWUwMDA2NjQ2MjNjOWNhN2I5ZjRkNTgwNDM4Il0sWyJzdGFuZGFsb25lLXB2cC1wcm90b2NvbC5qcyIsMzMzMSwiODdhYTRmZGQ2NTA3ZDY4NjNlNDRjN2Y0M2ZlNDBkY2ZmNjg1ZDEwNzRmMGE2N2M5ZjUyMzM3ZmMzYjk1ZThhMyJdLFsic3RhbmRhbG9uZS1wdnAuanMiLDEzODM0LCJiNjZmYTU2ZmNiNTBiOTlkZjAzNjMxYWFjYzI1OGZiOTAwYzY3MWZmNDhkYjMwODdmM2ViZmY2NWEzMTNmMWEyIl0sWyJzdGFuZGFsb25lLXB5cmFtaWQtcGxheWVyLmpzIiw0NjA1LCI5N2NlMzA2ZTFmZjMzZGMzYjA4Yzc0NmFiNmFlMWY0ZjEzYzAyNWUyYWJlY2Q2YWRhYzU0MzY3OTEwOWMwZGY5Il0sWyJzdGFuZGFsb25lLXB5cmFtaWQtc3RhdHVzLmpzIiw2MzQwLCIwYmUzMmYwZjE2Y2YzNGU0ZmVmYjdhNzMyMjg4ZTU2NDQyNGQ1Zjk5ZWFlYmRiYjIyOWU5MDBjYTE3YzQ4ZGU3Il0sWyJzdGFuZGFsb25lLXB5cmFtaWQuanMiLDExMTExLCJiZWI0ZWEzZjUwOGIzODNkMjcwMDlkYTBlM2I3YTcxMmFjN2UzNGQ4OTk5NTkzN2ViYmFmZWE5YTNjOWFlODRlIl0sWyJzdGFuZGFsb25lLXNraWxsLWpld2Vscy5qcyIsMzUzMywiNzBkOTcwZDJhM2FlODkxNmVmNGVmOTJiYmJhYjZjNGFkMTE1Y2ZkZWMxNjA3Yzc1NDFkMTI3ZGI2NWRmYTM5MyJdLFsic3RhbmRhbG9uZS1zcGxhc2guY3NzIiw1ODU3LCI4OWVjNDI5Mjg4YTM3ZGUyNzA1ZmJhY2ZhMWRiMjdjOGFkZjI0MmViMGU3MjFiYjBkZTZlMGM3YmFlMTZlOTZlIl0sWyJzdGFuZGFsb25lLXN0YWdlLXN0YXRlLmpzIiw2MDI5LCJmYWQyN2VmMTA0ZTQ2ODM4NWUxN2E4NTQ4MWFlOWE3OGM5ZmI5ZTc5NTEwZjYyY2QxOTJlMjNiYzMzNmQxNDY3Il0sWyJzdGFuZGFsb25lLXN0YXJ0dXAtYXNzZXRzLmpzIiw4NzMwLCJjZGYzMjM1NmYxMzczMjg3MGQxMzExN2RiNDA2OWU3M2Q5ODIyODNjNjQxOGNiYjAxM2RlNGJhYmU2NzM2N2MzIl0sWyJzdGFuZGFsb25lLXN0ZWFsdGguanMiLDI5MzYsIjMxNzllYmRjMzA4ZjcyNTFkZTA5OGU2YmUxMTViM2ZlN2Q0YWJmMzVhNmFkNjVhYjg4N2MxMDI1YjVlN2FjZjQiXSxbInN0YW5kYWxvbmUtdGltZS1zdG9wLmpzIiw1NTA1LCJlOGUxNDQxYTllZjM1OWM3ZmMxODU2MjU0NjdkM2ExMjM5YTk5NDMyZDBjZWNjZjBjNDQ0YzQxYTFjNzU0YWI1Il0sWyJzdGFuZGFsb25lLXRvd2VyLXJ1bnRpbWUuanMiLDQxNDEsIjZmODY4YzU0MDI1NTdkYmE1N2I3ZmUwOTRmZmE5ZDliNDEzMGY4ZTY0MzVjZGRmODI3MDI2NGJiYzAwMTQ1MjQiXSxbInN0YW5kYWxvbmUtdG93ZXIuanMiLDEyNjQwLCI0NTE2MDJhY2FhYjQ4MmQwMjNmNmU4OWRmYWJmN2E3MmZmZmU3YjY2YmU0ZWNkZDhkZDAzOWE5MzUxN2U4NmIyIl0sWyJzdGFuZGFsb25lLXRvd24tY2FtZXJhLmpzIiw2MTg4LCJhNWEzNWNmZjNhNjdiNTVkNjNkMjhmMGE5MDc0MzA4ZGEzZTA5ZTUxOTZlOGZlMDJiYTAzZDlkYzFhMGYwYTJlIl0sWyJzdGFuZGFsb25lLXRvd24tY2FwdGFpbi5qcyIsMzY1NCwiMjU5OWFhMmRlNTkxYTNjYzcxMmZlZGFlNTUwMzUxMmZlMjdlMWQ2ZDBjNjFhNjgzYzM4YTkzNDQwZmZjMTY0YyJdLFsic3RhbmRhbG9uZS10b3duLWNoYXQtZmVlZC5qcyIsNjk1MywiMmZkZjA1NjJlYmQ3MThkNDRhOThmMDE3NzBlYzM4M2U0MTljZGIwZWJlNTlmMGIxNzQ3NzFhYmE0MGVkOWVhMyJdLFsic3RhbmRhbG9uZS10b3duLWNoYXQtcHJvdG9jb2wuanMiLDUyMzEsIjNhN2FiNTcwMzEyNzU3NWEyNTg0N2QxZTIwN2U0MWZjNjJhMGU1MDdmMjNiZmRjOGQ1NjdkMDA4MzYwMzJjY2UiXSxbInN0YW5kYWxvbmUtdG93bi1jaGF0LmpzIiw4MzQ3LCJiNDY3NDU4ODJjOGJkNzkzYzA5Zjc3Y2RjNGFiMmFmZmJhY2U3ZmVlMTYzMzAzMDU2OGE4MmU0YjgxMzVlMzE5Il0sWyJzdGFuZGFsb25lLXRvd24tY29uZmlnLmpzb24iLDQ0OF0sWyJzdGFuZGFsb25lLXRvd24taW5zcGVjdC1wcm90b2NvbC5qcyIsNTMxMSwiZjViNmYzNmI5NWExYzc0NmI1NjQyYWZkMGI1MzY2MjcxYjQyZjIzMWE2NTc1ZTgwY2U3Y2ViNzkwOWUzYmM0MyJdLFsic3RhbmRhbG9uZS10b3duLWluc3BlY3QuanMiLDQ2ODIsImI4MWFlODM2NzYxYTQyZmI5MmViNzA0ODJhOGRmMjI4Mjk5Mjk0ODk0ZGNiOTI1ODEwYjUzOTRiOTc0OGM3NjIiXSxbInN0YW5kYWxvbmUtdG93bi1tb3Rpb24uanMiLDM0ODQsImVjYjY1N2U5MjFjY2U5NDBhNzE0NWE4NDdmMzQ1NDQ3NGQ1NmE0NDk3ZTdkZWQ2NzgzMTkwNzUxNzM2NDI4MGMiXSxbInN0YW5kYWxvbmUtdG93bi1uZXR3b3JrLmpzIiwxNDUzNCwiZTdjZGFlOTJlOGIzM2QwN2ZmOGIwOTJhMDlhOTFlYTY4MTJiZjAzY2EyZjdkNzRhZDU4ZTE1YWFhMTNiYjU3YiJdLFsic3RhbmRhbG9uZS10b3duLXBhcnR5LXByb3RvY29sLmpzIiwxNDUwLCI4NDlhMzY4YjcxNTg3ZjhjZmFmNTliOTY1NTkxNTEwMmJiOGMxNTA1M2UzZDc1MTQ4M2FhM2YzMjY5NmVhMWRlIl0sWyJzdGFuZGFsb25lLXRvd24tcGFydHkuanMiLDEwOTY4LCIzNzkzN2M4ODgwNmIxZjZlNTNjNjRmMTc1MDBiNGJiOWU5ZTQ1ZTYzN2VlOTQ2YzkxMzM5NzU2MmNkOWFiNDJjIl0sWyJzdGFuZGFsb25lLXRvd24tcHJvdG9jb2wuanMiLDk0OTMsIjBmZWNjYmIxYmM1MGE0ZGJhNGNmNDZhNDk5YWM2MGNiMTQ4ZjA5MTk4OWUyMmE3OTU2MGQzOWJiYTQ0ZWU5YTYiXSxbInN0YW5kYWxvbmUtdG93bi1wdnAtcHJvdG9jb2wuanMiLDI5NTEsIjIzYjdlNDkxNzE0ZWU0ODJhMTFiNzY3ZTUzY2VkMWU5NzQxY2Y1NmY0ZGZhN2Y2NTBhMWMyOWM5NDM3MTkzZWYiXSxbInN0YW5kYWxvbmUtdG93bi1wdnAtdWkuanMiLDI4OTEsIjAwZWIxNjhiOTU1OGU2YzE5MGExZDcwMjJhYzZmYjVhZTkyMWZmZjYyYzRhNmQ3NGIwNzVjNDkwYWI5NzkxOGQiXSxbInN0YW5kYWxvbmUtdG93bi1wdnAuanMiLDE0MDgxLCI3Mzc4ZWE4MDY0ZWNmZDJmNTgxZWI3ODI4MzRlOWE0ZTI1NWY5OTFmN2FmOTE0MDViZjU1ZWE0YjVkNTMxYmMzIl0sWyJzdGFuZGFsb25lLXRvd24tcXVpY2stcGFydHkuanMiLDEzMjM0LCI1Y2RkYzFjZjU5MWE1NjIwODVlY2U4MDMxZTgwOTI3N2RiMjhkNjhiMzE1OTExNDEzNmU5MmIwM2E3MTJkMzU1Il0sWyJzdGFuZGFsb25lLXRvd24tcm9vbXMtY2xpZW50LmpzIiw3NTc1LCJjZmZmZTI2YzZlZmFhZDM4MTAyODM4M2Y4NThjMDlkZjQ5NWVlM2I4NzBhN2I3MTFhNjFjNzU4ODI2OGY5ZWVjIl0sWyJzdGFuZGFsb25lLXRvd24tcm9vbXMuY3NzIiw1ODk5LCJkZTk2YzBkNmZkNjEyYmFiYzM0MzZhM2Q1YjkwMWE1YmEzODM2NjBlNzcxYWU5NWM1NjBkMmU5YjlkZmIxYzMxIl0sWyJzdGFuZGFsb25lLXRvd24tcm9vbXMuanMiLDE3MjE5LCI3ZTE3YzMwMmU2MWQ0NGE2OGIzNjcyMzBiNjMxNDE3MzYxYzQ1NTBkMTg0ZjIwZDJiOThiYWQ3YTAwMzM4NGZmIl0sWyJzdGFuZGFsb25lLXRvd24tc2VydmljZXMuanMiLDY0NzUsIjUyYzMwNGM2NDY0NWIzOGU1YTAxZDg0N2M2MmUxN2U1MGZjMGFlN2E2MTBkYjdlNDY5ZGJiOGE3MTRlZGQxZjUiXSxbInN0YW5kYWxvbmUtdG93bi13aGlzcGVyLmpzIiw4NDIxLCJmNWE5OTNkOGViYzA4MGVlYTZiN2RlMzIwYTI5OTFmZjk3YjkwN2MzNWZkZmEyZjExZTkwNzg5ZTQxODY1ODBjIl0sWyJzdGFuZGFsb25lLXRvd24uY3NzIiwxMjc0MCwiNjE5YzQ3NDc4MDJlZmVmZGE2YTc5MDhjYTY1MjcyNzJiYTc4MjVmZmVkNDhhYTkyMDRjNWE1MDU5NzkwNGQyZSJdLFsic3RhbmRhbG9uZS10b3duLmpzIiwyNTEwNCwiOGNkODY0OWY3NTA5ZmEzYWNhZWEyMzdkMGIzNGZiN2I0M2U3MDZmZDEwYjg4YTNkNzA0YTBhMTVkODY5ZmMzNCJdLFsic3RhbmRhbG9uZS13ZWFwb24tZHJvcHMuanMiLDE1MTUsImIzYjkxNzBkMTgyODE2OWExOWRkZGRiNDIyYzg4ODU5MjMwODUxOWFkODkyM2FmZDBjODM0NGY5MDQ5NmZhM2QiXSxbInN0YW5kYWxvbmUtd29ybGQtYm9zcy1wcm90b2NvbC5qcyIsODkyOCwiNzY0NTM3OGEyYjkzYWM3ZDg3ZmRmNWJlNTk5ZjQ1ZmZmYzllYWM4YTIzMWM5ZGJjZGZmYTI2NzY1ZDIwMjI4MCJdLFsic3RhbmRhbG9uZS13b3JsZC1ib3NzLmpzIiwzOTU0OSwiZDBlZmIwMjNjYTM3ODM4NzIyNDc2ZTAxOWIyYmM3NmRlMzIzYWZjMjllZTA2MDA1YjJhZGYwYWViNWE3ZDQ3NyJdLFsidG9vbGJveC5qcyIsMTk4OTMxLCJiNWFkMjdkZDI1OTcwZTMxYTg0MzEzZGRiZDFkMWM0ZTQ4MmJhZWM1ZWMwMDU0NjRhMjgzOWViNDUwOGZiZGVhIl0sWyJ2ZW5kb3Ivc3VwYWJhc2UtY2xpZW50LmpzIiwyMjc2MjIsImJjY2VmYjM1ZDk0OGU2Y2FkMzk3OTMwYzZjYTc0YmY3NzVmNzQ5MDFkMzMzYTI3ODI4ZTQ3NWY2YTQwNzI2MmIiXSxbImFzc2V0cy9tYW5pZmVzdC5qc29uIiw2ODAyMDcsImJlYTYxNGVkNGM3YmQ1MTJkMjY4MzMzOWVjMDM4ZjMxNDhiN2YyYzk2YWUxOWZmN2E3NWQ0ODljZmFhZDBlZDIiXSxbImFzc2V0cy9zdGFydHVwLXBhY2tzLmpzb24iLDQ3NDQ4LCIwNDRmMWViMzM3NTIwYWYyZTk1MmEyNWFmOGVjOWVhYjRhNTAyOWU1ZTI1MjRiMTI3ODE3OGMwMTYyMmNmM2Y3Il0sWyJhc3NldHMvcGFja3Mvc3RhcnR1cC04OGVkODVlZWNlOTYzZDZkLmJpbiIsMTg2OTg1LCI4OGVkODVlZWNlOTYzZDZkYjEyYTdmYjZjNGUzOTViYWM0ODI0NjhkZjNlNzViODBkNGJkNzc2NTEwMjkwYTJhIl0sWyJhc3NldHMvcGFja3Mvc3RhcnR1cC1jMDY5OTY4ZTFjOTIwY2MxLmJpbiIsMjI1MTIwLCJjMDY5OTY4ZTFjOTIwY2MxMzY1ODVmOGM2ZmE0ODc2NmFmZWM4ZDgyNTA5YTM5YmRmZDYyMWI2NGNmNjIyMDU4Il0sWyJhc3NldHMvcGFja3Mvc3RhcnR1cC1hNTk1OTcxYzEyZTMxMGJlLmJpbiIsMTA0ODQ3LCJhNTk1OTcxYzEyZTMxMGJlZjViODFhYTkyYmJkNzI5YTU3Y2U0NDM4YTY5Mzc4ZDE4YjM4YTZjM2U4YzZhNzUxIl1d'));
const COLLISION_HASH = FILES.find(([file]) => file === COLLISION)?.[2];
const PRECACHE = FILES.filter(([file]) => file !== COLLISION);
const SCOPE = new URL(self.registration.scope);
const INDEX = new URL('index.html', SCOPE).href;

const TOTAL = PRECACHE.reduce((n, [, size]) => n + size, 0) || 1;

// lo que lleva bajado, a las páginas abiertas (como mucho cada 100 ms): la portada enseña «Actualizando… X%» (pwa.ts)
let loaded = 0;
let lastReport = 0;
async function report(force) {
  const now = Date.now();
  if (!force && now - lastReport < 100) return;
  lastReport = now;
  const p = Math.min(1, loaded / TOTAL);
  for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ t: 'sw-progress', p });
}

async function matchesHash(response, expected) {
  if (!expected) return true;
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return actual === expected;
}

// A first visit has just requested most of the shell. A URL alone does not
// establish freshness (even a build/*.js path may keep its old name).
async function verifiedResponse(url, expected) {
  for (const cache of expected ? ['force-cache', 'reload'] : ['reload']) {
    const response = await fetch(new Request(url, { cache, priority: 'low' }));
    if (!response.ok) {
      if (cache === 'reload') throw new Error(url + ': ' + response.status);
      continue;
    }
    if (await matchesHash(response, expected)) return response;
  }
  throw new Error('Stale deployment: ' + url);
}

async function precache() {
  const shell = await caches.open(SHELL);
  const assets = await caches.open(ASSETS);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, PRECACHE.length) }, async () => {
    while (next < PRECACHE.length) {
      const [url, size, hash] = PRECACHE[next++];
      // Original-file fallback requires a network. Never replace a working
      // offline version until the entire startup set has been stored.
      const cache = url.startsWith('assets/') ? assets : shell;
      const response = await verifiedResponse(url, hash);
      await cache.put(url, response);
      loaded += size;
      void report(false);
    }
  }));
  await report(true);
}

self.addEventListener('install', (e) => {
  e.waitUntil(precache());
});

self.addEventListener('activate', (e) => {
  const keep = [SHELL, ASSETS, FONTS];
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ro-') && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// la página manda 'skip-waiting' cuando el jugador acepta la versión nueva
self.addEventListener('message', (e) => {
  const d = e.data;
  if (d === 'skip-waiting') self.skipWaiting();
  else if (d && d.t === 'release?') e.ports[0]?.postMessage({ t: 'release', release: RELEASE });
});

// ignoreVary: el servidor puede mandar "Vary: Origin" y los módulos JS/CSS se piden con cabecera Origin
// version: se añade a la URL al bajarlo (?v=) para que la CDN (Cloudflare) no devuelva la copia de antes del despliegue
// la caché puede fallar (borrados los datos del sitio con el worker aún vivo, almacenamiento lleno o bloqueado): entonces
// se va a la red como sin worker, en vez de dejar la página sin sus archivos
const openCache = (name) => caches.open(name).catch(() => null);
const cached = (cache, req, opts) => (cache ? cache.match(req, opts).catch(() => undefined) : undefined);
const store = (cache, req, res) => void cache?.put(req, res).catch(() => {});

async function cacheFirst(req, cacheName, version) {
  const cache = await openCache(cacheName);
  // The map decoder can reject a truncated body even after HTTP 200.
  const reload = req.cache === 'reload';
  const hit = !reload && await cached(cache, req, { ignoreVary: true });
  if (hit) return hit;
  let net = req;
  if (version) {
    const u = new URL(req.url);
    u.searchParams.set('v', version);
    net = u.href;
  }
  const res = await fetch(net, reload ? { cache: 'reload' } : undefined);
  if (res.status === 200 && cache) {
    if (reload) {
      // The renderer immediately requests the same URL after a repair.
      await cache.put(req, res.clone()).catch(() => cache.delete(req, { ignoreVary: true }).catch(() => {}));
    } else store(cache, req, res.clone());
  }
  return res;
}

// Older workers could cache a truncated 200 response. Check existing entries
// as well as new downloads, without making WASM a prerequisite for startup.
async function collisionModule(req) {
  if (!COLLISION_HASH) return Response.error();
  const cache = await openCache(SHELL);
  const hit = await cached(cache, req, { ignoreVary: true });
  const valid = hit?.status === 200 && await matchesHash(hit, COLLISION_HASH).catch(() => false);
  if (valid && req.cache !== 'reload') return hit;
  if (hit && !valid) await cache.delete(req, { ignoreVary: true }).catch(() => {});
  const url = new URL(req.url);
  url.searchParams.set('v', SHELL);
  // A forced refresh may fail offline. Only the current verified build is safe to reuse.
  const response = await fetch(url.href, { cache: 'no-store' }).catch(() => null);
  if (response?.status !== 200 || !await matchesHash(response, COLLISION_HASH).catch(() => false)) {
    return valid ? hit : Response.error();
  }
  await cache?.put(req, response.clone()).catch(() => {});
  return response;
}

// While another deployment installs, keep this worker's manifest paired with
// its verified packs. An incomplete deployment must not poison offline reload.
const MANIFEST_HASH = PRECACHE.find(([file]) => file === 'assets/manifest.json')?.[2];
async function networkFirst(req, cacheName) {
  const cache = await openCache(cacheName);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res.status !== 200 || !await matchesHash(res, MANIFEST_HASH)) {
      return (await cached(cache, req, { ignoreVary: true })) || res;
    }
    store(cache, req, res.clone());
    return res;
  } catch (err) {
    const hit = await cached(cache, req, { ignoreVary: true });
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await openCache(cacheName);
  const hit = await cached(cache, req, { ignoreVary: true });
  const net = fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') store(cache, req, res.clone());
    return res;
  });
  return hit || net;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  // la música va por <audio>, que pide trozos (Range): esa la sirve la red tal cual
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(staleWhileRevalidate(req, FONTS));
    return;
  }
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;

  // solo la portada es el juego; otras páginas (legal.html) van a la red como cualquier web
  if (req.mode === 'navigate' && (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + 'index.html')) {
    e.respondWith(caches.match(INDEX, { cacheName: SHELL, ignoreVary: true }).catch(() => undefined).then((r) => r || fetch(req)));
    return;
  }
  if (url.pathname === SCOPE.pathname + 'assets/manifest.json') {
    e.respondWith(networkFirst(req, ASSETS));
    return;
  }
  if (url.pathname === SCOPE.pathname + COLLISION) {
    e.respondWith(collisionModule(req));
    return;
  }
  if (url.pathname.startsWith(SCOPE.pathname + 'assets/')) {
    e.respondWith(cacheFirst(req, ASSETS, ASSETS));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: SHELL, ignoreSearch: true, ignoreVary: true }).catch(() => undefined).then((r) => r || fetch(req)));
});
