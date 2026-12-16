import pandas as pd, numpy as np, joblib, json
from xgboost import XGBRegressor
from sklearn.metrics import r2_score, mean_absolute_error
CATS=['Crop','Season','State']; F=CATS+['Crop_Year','Area','Annual_Rainfall']
d=pd.read_csv('crops.csv')
for c in CATS: d[c]=d[c].str.strip()
d=d[(d.Crop_Year<=2020)&(d.Area>0)]   # 2021-24 rows look model-generated
levels={c:sorted(d[c].unique()) for c in CATS}
def enc(x):
    x=x[F].copy()
    for c in CATS: x[c]=pd.Categorical(x[c],categories=levels[c])
    return x
def fit(x): return XGBRegressor(n_estimators=500,max_depth=6,learning_rate=.05,subsample=.8,colsample_bytree=.8,random_state=42,enable_categorical=True).fit(enc(x),np.log1p(x.Yield))
tr,te=d[d.Crop_Year<=2017],d[d.Crop_Year>2017]
p=np.expm1(fit(tr).predict(enc(te)))
m={'split':'train 1997-2017, test 2018-2020','r2_log':round(float(r2_score(np.log1p(te.Yield),np.log1p(p))),3),'median_abs_error':round(float(np.median(abs(te.Yield-p))),3),'mae':round(float(mean_absolute_error(te.Yield,p)),2),'test_rows':len(te)}
joblib.dump({'model':fit(d),'levels':levels,'features':F,'metrics':m},'model.pkl'); print(m)
