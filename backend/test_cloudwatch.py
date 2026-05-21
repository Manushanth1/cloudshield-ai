import boto3
from datetime import datetime, timedelta

# Replace with your actual instance ID (looks like i-0abc1234def56789)
INSTANCE_ID = "i-04f7a78ac61e8d155"

cloudwatch = boto3.client('cloudwatch', region_name='ap-south-1')

response = cloudwatch.get_metric_statistics(
    Namespace='AWS/EC2',
    MetricName='CPUUtilization',
    Dimensions=[{'Name': 'InstanceId', 'Value': INSTANCE_ID}],
    StartTime=datetime.utcnow() - timedelta(hours=1),
    EndTime=datetime.utcnow(),
    Period=300,
    Statistics=['Average']
)

print(f"Instance: {INSTANCE_ID}")
print(f"Datapoints found: {len(response['Datapoints'])}")

if response['Datapoints']:
    for point in sorted(response['Datapoints'], key=lambda x: x['Timestamp']):
        print(f"  Time: {point['Timestamp']} | CPU: {point['Average']:.2f}%")
else:
    print("No data yet — wait 5 minutes after launching EC2 and try again")
