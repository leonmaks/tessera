# Regression RED
Before any production edit, real Edge assertions failed as intended:
- browser-red.log: actual16px versus required14px.
- gesture-font-red.log: platform font list versus Inter; divider double-click leaves sidebar open instead of width0.
The max-failure runner's extra termination message is retained; targeted two-case run separately confirms actual behavior failures. No environment-only failure accepted as RED.
